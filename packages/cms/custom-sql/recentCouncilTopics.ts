import { Prisma } from '@prisma/client'

export const getRecentCouncilTopicsSql = (cities: string[]) => Prisma.sql`
  WITH meetings AS (
    SELECT id, city, ROW_NUMBER() OVER (
      PARTITION BY city ORDER BY term DESC, id DESC
    ) AS rn
    FROM CouncilMeeting
    WHERE city IN (${Prisma.join(cities)})
  ), featured AS (
    SELECT t.id, t.city, t.slug, t.title, m.id AS meeting_id
    FROM CouncilTopic t
    JOIN meetings m ON m.city = t.city AND m.rn = 1
    WHERE t.type = 'twreporter'
  ), work AS (
    SELECT t.id AS topic_id, s.id AS speech_id, NULL AS bill_id, cm.councilor AS councilor_id
    FROM featured t
    JOIN _CouncilSpeech_topic st ON st.B = t.id
    JOIN CouncilSpeech s ON s.id = st.A AND s.councilMeeting = t.meeting_id
    LEFT JOIN _CouncilMember_speech ms ON ms.B = s.id
    LEFT JOIN CouncilMember cm ON cm.id = ms.A

    UNION ALL

    SELECT t.id, NULL, b.id, cm.councilor
    FROM featured t
    JOIN _CouncilBill_topic bt ON bt.B = t.id
    JOIN CouncilBill b ON b.id = bt.A AND b.councilMeeting = t.meeting_id
    LEFT JOIN _CouncilBill_councilMember bm ON bm.A = b.id
    LEFT JOIN CouncilMember cm ON cm.id = bm.B
  ), totals AS (
    SELECT topic_id, COUNT(DISTINCT speech_id) AS speechCount,
      COUNT(DISTINCT bill_id) AS billCount,
      COUNT(DISTINCT councilor_id) AS councilorCount
    FROM work
    GROUP BY topic_id
  ), ranked AS (
    SELECT t.city, t.slug, t.title, speechCount, billCount, councilorCount,
      ROW_NUMBER() OVER (
        PARTITION BY t.city
        ORDER BY speechCount DESC, billCount DESC, councilorCount DESC, t.id ASC
      ) AS rn
    FROM featured t JOIN totals ON totals.topic_id = t.id
  )
  SELECT city, slug, title, speechCount, billCount, councilorCount
  FROM ranked WHERE rn = 1 ORDER BY city
`
