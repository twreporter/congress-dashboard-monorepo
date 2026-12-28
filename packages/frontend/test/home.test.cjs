const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

// One module graph per simulated server render. React's cache is a no-op
// outside a server renderer, so share the zero-argument promise here.
function render(fetchHomeData, keystoneFetch) {
  const modules = {
    react: {
      cache(fn) {
        let promise
        return () => (promise ??= fn())
      },
    },
    ...(fetchHomeData ? { '@/app/api/home/fetch': { fetchHomeData } } : {}),
    '@/app/api/_graphql/keystone': { default: keystoneFetch },
    '@/utils/logger': { default: { error() {} } },
    'next/server': { NextResponse: Response },
    '@/fetchers/utils': { getImageLink: () => '' },
    '@/utils/councilor': { formatAdministrativeDistrict: () => '' },
  }
  function load(name) {
    if (modules[name]) return modules[name]
    if (!name.startsWith('@/')) return require(name)
    const file = path.resolve(__dirname, '../src', name.slice(2) + '.ts')
    const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    })
    const module = { exports: {} }
    new Function('require', 'module', 'exports', outputText)(
      load,
      module,
      module.exports
    )
    modules[name] = module.exports
    return module.exports
  }
  const entrance = load('@/app/api/home/unit-entrance/query')
  return {
    recentFocus: load('@/app/api/home/recent-focus/route').GET,
    activities: load('@/app/api/home/activities/query').default,
    entrance: entrance.default,
    external: entrance.externalCouncils,
    ...load('@/constants/council'),
  }
}

function sample(slugs) {
  return render(async (query, variables) => {
    if (query.includes('HomeLatestMeetings')) {
      return {
        legislativeMeetings: [{ id: 'l', term: 11 }],
        councilMeetings: [{ id: 'c', city: 'taipei', term: 14 }],
      }
    }
    if (query.includes('HomeCandidates')) {
      const members = slugs.map((slug, i) => ({
        id: String(i),
        party: slug ? { slug } : null,
      }))
      return {
        legislativeYuanMembers: members.filter((_, i) => i % 2 === 0),
        councilMembers: members.filter((_, i) => i % 2 === 1),
      }
    }
    assert.match(
      query,
      /speeches\(orderBy: \[{ date: desc }\], take: 1\) { date }/
    )
    assert.match(
      query,
      /speech\(orderBy: \[{ date: desc }\], take: 1\) { date }/
    )
    const person = (id) => ({ name: slugs[id] ?? 'independent', slug: id })
    return {
      legislativeYuanMembers: variables.legislatorIds.map((id) => ({
        id,
        legislator: person(id),
        legislativeMeeting: { term: 11 },
        speeches: [{ date: '2026-01-02' }],
      })),
      councilMembers: variables.councilorIds.map((id) => ({
        id,
        councilor: person(id),
        councilMeeting: { term: 14 },
        city: 'taipei',
        speech: [{ date: '2026-03-04' }],
      })),
    }
  }).activities()
}

test('4/4/2 quotas span both member types and dates come from nested speeches', async () => {
  const people = await sample([
    ...Array(6).fill('kmt'),
    ...Array(6).fill('dpp'),
    'tpp',
    null,
    'ind',
  ])
  assert.equal(people.length, 10)
  assert.equal(new Set(people.map(({ id }) => id)).size, 10)
  for (const party of ['kmt', 'dpp']) {
    assert.equal(people.filter(({ name }) => name === party).length, 4)
  }
  for (const person of people) {
    if (person.type === 'councilor') {
      assert.equal(person.latestDate, '2026/3/4')
      assert.equal(person.description, '第 14 屆')
      assert.ok(person.district)
    } else {
      assert.equal(person.latestDate, '2026/1/2')
    }
  }
})

test('shortages are not backfilled and unaffiliated members count as other', async () => {
  const people = await sample(['kmt', ...Array(8).fill('dpp'), null])
  assert.deepEqual(people.map(({ name }) => name).sort(), [
    'dpp',
    'dpp',
    'dpp',
    'dpp',
    'independent',
    'kmt',
  ])
})

test('both consumers share latest IDs and terms, with entrances in configured order', async () => {
  let requests = 0
  const home = render(async (query, variables) => {
    if (query.includes('HomeLatestMeetings')) {
      requests++
      assert.deepEqual(variables.where.city.in, home.VALID_COUNCILS)
      assert.match(
        query,
        /legislativeMeetings\(orderBy: \[{ term: desc }\], take: 1\)/
      )
      return {
        legislativeMeetings: [{ id: 'l', term: 11 }],
        councilMeetings: [
          { city: second, id: 'old', term: 2 },
          { city: first, id: 'a', term: 14 },
          { city: second, id: 'b', term: 3 },
          { city: first, id: 'older', term: 13 },
        ],
      }
    }
    assert.match(query, /HomeCandidates/)
    assert.deepEqual(variables.legislatorWhere, {
      legislativeMeeting: { id: { in: ['l'] } },
      isActive: { equals: true },
      speeches: { some: {} },
    })
    assert.deepEqual(variables.councilorWhere.councilMeeting.id.in.sort(), [
      'a',
      'b',
    ])
    assert.deepEqual(variables.councilorWhere.isActive, { equals: true })
    assert.deepEqual(variables.councilorWhere.speech, { some: {} })
    return { legislativeYuanMembers: [], councilMembers: [] }
  })
  const [first, second] = home.VALID_COUNCILS
  const [people, units] = await Promise.all([
    home.activities(),
    home.entrance(),
  ])
  assert.equal(requests, 1)
  assert.deepEqual(people, [])
  assert.equal(units.legislativeTerm, 11)
  assert.deepEqual(
    units.councils.slice(0, 2).map(({ city, term }) => [city, term]),
    [
      [first, 14],
      [second, 3],
    ]
  )
  assert.deepEqual(units.councils.slice(2), home.external)
  assert.deepEqual(
    home.external,
    home.EXTERNAL_COUNCILS.map((item) => ({ ...item, isExternal: true }))
  )
})

test('meeting failures propagate to both API callers', async () => {
  const home = render(async () => {
    throw new Error('meeting failure')
  })
  await assert.rejects(home.activities(), /meeting failure/)
  await assert.rejects(home.entrance(), /meeting failure/)
})

test('complete focus preserves council order and caches valid empty results', async () => {
  const home = render(null, async (body) => {
    const { variables } = JSON.parse(body)
    if (!variables) return { data: { recentCongressTopics: [] } }
    assert.deepEqual(variables.cities, home.VALID_COUNCILS)
    return {
      data: {
        recentCouncilTopics: [{ city: 'tainan' }, { city: 'taipei' }],
      },
    }
  })
  const res = await home.recentFocus()
  assert.equal(res.status, 200)
  if (process.env.NEXT_PUBLIC_RELEASE_BRANCH !== 'master') {
    assert.match(res.headers.get('cache-control'), /s-maxage=7200/)
  }
  assert.deepEqual(await res.json(), {
    status: 'success',
    data: { congress: [], council: [{ city: 'taipei' }, { city: 'tainan' }] },
  })
})

for (const failure of ['congress', 'council', 'both']) {
  test(`focus failure: ${failure} is never cached`, async () => {
    const home = render(null, async (body) => {
      if (body.includes('recentCongressTopics')) {
        if (failure !== 'council') throw new Error('CMS offline')
        return { data: { recentCongressTopics: [{ slug: 'topic' }] } }
      }
      if (failure !== 'congress') return { errors: [{ message: 'failed' }] }
      return { data: { recentCouncilTopics: [{ city: 'taipei' }] } }
    })
    const res = await home.recentFocus()
    assert.equal(res.headers.get('cache-control'), 'no-store')
    const result = await res.json()
    if (failure === 'both') {
      assert.equal(res.status, 500)
      assert.equal(result.status, 'error')
    } else {
      assert.equal(res.status, 200)
      assert.deepEqual(result.data[failure], [])
      const other = failure === 'congress' ? 'council' : 'congress'
      assert.equal(result.data[other].length, 1)
    }
  })
}
