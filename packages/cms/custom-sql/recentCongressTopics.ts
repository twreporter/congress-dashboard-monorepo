import { Prisma } from '@prisma/client'

export const getRecentCongressTopicsSql = (today: string) => Prisma.sql`
  WITH recent AS (
    SELECT s.id, s.legislativeMeeting, m.term AS meetingTerm, s.term AS sessionTerm,
      ROW_NUMBER() OVER (ORDER BY s.startTime DESC, s.id DESC) AS pos
    FROM LegislativeMeetingSession s
    JOIN LegislativeMeeting m ON m.id = s.legislativeMeeting
    WHERE s.startTime <= ${today}
    ORDER BY s.startTime DESC, s.id DESC
    LIMIT 5
  ), totals AS (
    SELECT st.B AS topicId, r.pos, CAST(COUNT(*) AS SIGNED) AS speechCount,
      COUNT(DISTINCT CASE WHEN r.pos = 1 THEN s.legislativeYuanMember END) AS legislatorCount
    FROM recent r
    JOIN Speech s ON s.legislativeMeetingSession = r.id AND s.legislativeMeeting = r.legislativeMeeting
    JOIN _Speech_topics st ON st.A = s.id
    GROUP BY st.B, r.pos
  ), ranked AS (
    SELECT cur.topicId, cur.speechCount, cur.legislatorCount,
      cur.speechCount - COALESCE(prev.speechCount, 0) AS increase
    FROM totals cur
    LEFT JOIN totals prev ON prev.topicId = cur.topicId AND prev.pos = 2
    WHERE cur.pos = 1
    ORDER BY increase DESC, cur.speechCount DESC, cur.topicId ASC
    LIMIT 6
  )
  SELECT t.slug, t.title, ranked.speechCount, ranked.legislatorCount, ranked.increase,
    r.meetingTerm, r.sessionTerm, r.pos, COALESCE(h.speechCount, 0) AS sessionCount
  FROM ranked
  JOIN Topic t ON t.id = ranked.topicId
  CROSS JOIN recent r
  LEFT JOIN totals h ON h.topicId = t.id AND h.pos = r.pos
  ORDER BY ranked.increase DESC, ranked.speechCount DESC, t.id ASC, r.pos DESC
`
