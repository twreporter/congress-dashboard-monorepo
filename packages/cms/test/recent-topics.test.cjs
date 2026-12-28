const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { compileFunction } = require('node:vm')
const { DatabaseSync } = require('node:sqlite')
const ts = require('typescript')

/** @param {string} filename @returns {any} */
function load(filename) {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  })
  const exports = {}
  compileFunction(outputText, ['exports', 'require'], { filename })(
    exports,
    (/** @type {string} */ name) => {
      if (name === '../../environment-variables')
        return { nodeEnv: 'production' }
      if (name.startsWith('.'))
        return load(path.resolve(path.dirname(filename), `${name}.ts`))
      return require(name)
    }
  )
  return exports
}

const schemas = path.resolve(__dirname, '../extend-graphql-schemas')
const congress = load(path.join(schemas, 'recent-congress-topics.ts'))
  .recentCongressTopicsResolver.Query.recentCongressTopics
const council = load(path.join(schemas, 'recent-council-topics.ts'))
  .recentCouncilTopicsResolver.Query.recentCouncilTopics

// Both queries use SQL supported by SQLite, including window functions.
/** @param {import('node:test').TestContext} t */
function fixture(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const query = t.mock.fn(
    (/** @type {{sql: string, values: string[]}} */ statement) => {
      const prepared = db.prepare(statement.sql)
      prepared.setReadBigInts(true)
      return prepared.all(...statement.values)
    }
  )
  const context = {
    session: { data: { role: 'developer_headless_account' } },
    prisma: { $queryRaw: query },
  }
  return { db, context, query }
}

test('congress ranks growth of 1001 above volume and returns five chronological points', async (t) => {
  const { db, context } = fixture(t)
  db.exec(`
    CREATE TABLE LegislativeMeeting(id, term);
    CREATE TABLE LegislativeMeetingSession(id, legislativeMeeting, term, startTime);
    CREATE TABLE Speech(id, legislativeMeeting, legislativeMeetingSession, legislativeYuanMember);
    CREATE TABLE _Speech_topics(A, B);
    CREATE TABLE Topic(id, slug, title);
    INSERT INTO LegislativeMeeting VALUES (1, 11);
    INSERT INTO LegislativeMeetingSession VALUES
      (1,1,1,'2024-01-01'), (2,1,2,'2024-02-01'), (3,1,3,'2024-03-01'),
      (4,1,4,'2024-04-01'), (5,1,5,'2024-05-01'), (6,1,6,'2024-06-01'),
      (7,1,7,'2999-01-01');
    INSERT INTO Topic VALUES (1,'growth','Growth'), (2,'volume','Volume');
    WITH RECURSIVE ids(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM ids WHERE n<1003)
    INSERT INTO Speech SELECT n,1,6,n%2 FROM ids;
    INSERT INTO _Speech_topics SELECT id,1 FROM Speech WHERE id<=1002;
    INSERT INTO _Speech_topics SELECT id,2 FROM Speech;
    INSERT INTO Speech VALUES (1004,1,5,1),(1005,1,5,1),(1006,1,5,1),(1007,1,2,1);
    INSERT INTO _Speech_topics VALUES (1004,1),(1004,2),(1005,2),(1006,2),(1007,1);
  `)
  const [first, second] = await congress(null, {}, context)
  assert.equal(second.increase, 1000)
  assert.deepEqual(first, {
    slug: 'growth',
    title: 'Growth',
    speechCount: 1002,
    legislatorCount: 2,
    increase: 1001,
    chartData: [1, 0, 0, 1, 1002].map((count, i) => ({
      term: `11屆${i + 2}會期`,
      count,
    })),
  })

  db.exec('DELETE FROM LegislativeMeetingSession WHERE id < 5')
  const [short] = await congress(null, {}, context)
  assert.deepEqual(short.chartData, [
    ...Array(3).fill({ term: '', count: 0 }),
    ...first.chartData.slice(-2),
  ])
})

test('council ranks distinct latest-term work per city in one bound query', async (t) => {
  const { db, context, query } = fixture(t)
  db.exec(`
    CREATE TABLE CouncilMeeting(id, city, term);
    CREATE TABLE CouncilTopic(id, city, slug, title, type);
    CREATE TABLE CouncilSpeech(id, councilMeeting);
    CREATE TABLE CouncilBill(id, councilMeeting);
    CREATE TABLE CouncilMember(id, councilor);
    CREATE TABLE _CouncilSpeech_topic(A, B);
    CREATE TABLE _CouncilBill_topic(A, B);
    CREATE TABLE _CouncilMember_speech(A, B);
    CREATE TABLE _CouncilBill_councilMember(A, B);
    INSERT INTO CouncilMeeting VALUES (1,'a',3),(2,'a',4),(3,'b',1),(4,'c',5);
    INSERT INTO CouncilTopic VALUES
      (1,'a','fewer-bills','A','twreporter'),(2,'a','fewer-members','A','twreporter'),
      (4,'a','tie','A','twreporter'),(3,'a','winner','A','twreporter'),
      (5,'a','excluded','A','other'),(6,'b','bill-only','B','twreporter'),
      (7,'c','unrequested','C','twreporter');
    INSERT INTO CouncilSpeech VALUES (1,2),(2,2),(3,1),(4,4),(5,2);
    INSERT INTO CouncilBill VALUES (1,2),(2,3),(3,1);
    INSERT INTO _CouncilSpeech_topic VALUES
      (1,3),(1,4),(2,1),(2,2),(3,1),(4,1),(4,7),(1,5),(2,5),(5,6);
    INSERT INTO _CouncilBill_topic VALUES (1,2),(1,3),(1,4),(2,6),(3,1);
    INSERT INTO CouncilMember VALUES (1,10),(2,10),(3,20);
    INSERT INTO _CouncilMember_speech VALUES (1,1),(3,1);
    INSERT INTO _CouncilBill_councilMember VALUES (1,1),(1,2);
  `)
  const cities = ['a', 'b', 'a', "x'y"]
  const result = await council(null, { cities }, context)
  assert.equal(query.mock.callCount(), 1)
  const statement = /** @type {{sql: string, values: string[]}} */ (
    query.mock.calls[0].arguments[0]
  )
  assert.deepEqual(statement.values, cities)
  assert.doesNotMatch(statement.sql, /x'y|JOIN\s+(Councilor|Photo)\b/i)
  assert.match(statement.sql, /ROW_NUMBER\s*\(/i)
  assert.deepEqual(result, [
    {
      city: 'a',
      slug: 'winner',
      title: 'A',
      speechCount: 1,
      billCount: 1,
      councilorCount: 2,
    },
    {
      city: 'b',
      slug: 'bill-only',
      title: 'B',
      speechCount: 0,
      billCount: 1,
      councilorCount: 0,
    },
  ])
})

test('access denial and empty city lists do not query the database', async (t) => {
  const { context, query } = fixture(t)
  for (const resolve of [congress, council]) {
    for (const session of [undefined, { data: { role: 'unsupported' } }]) {
      await assert.rejects(
        resolve(null, { cities: ['a'] }, { ...context, session }),
        /Access denied/
      )
    }
  }
  assert.deepEqual(await council(null, { cities: [] }, context), [])
  assert.equal(query.mock.callCount(), 0)
})
