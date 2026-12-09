'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import useSWR, { useSWRConfig } from 'swr'
// services
import { useAuth } from '@/services/auth/auth-provider'
// utils
import { getLoginUrl } from '@/utils/get-login-url'
import toastr from '@/utils/toastr'

type TargetBase = {
  /** Name of what is followed, shown in the confirmation toast. */
  title: string
}

/** A record followed by id: a member, or a single piece of council work. */
type MemberTarget = TargetBase & {
  kind: 'member'
  type:
    | 'councilMember'
    | 'legislativeYuanMember'
    | 'councilSpeech'
    | 'speech'
    | 'councilBill'
  targetId: string
  /** Sessions a legislator page is narrowed to; omit for all sessions. */
  sessionTerms?: number[]
}

/**
 * A topic, or a person x topic pair, optionally within a council, identified
 * by slugs and term.
 */
type ComboTarget = TargetBase & {
  kind: 'combo'
  combo: 'topic' | 'councilTopic' | 'topicLegislator' | 'councilTopicCouncilor'
  params: Record<string, string | number>
  /** Page the pair is followed from; where its saved card opens. */
  source?: 'topic' | 'legislator' | 'councilor'
  /**
   * Sessions the page is narrowed to. Only sent when following; omit for all
   * sessions. It is not part of the follow's identity.
   */
  sessionTerms?: number[]
}

export type FollowTarget = MemberTarget | ComboTarget

const apiBase = process.env.NEXT_PUBLIC_API_URL

const resolveEndpoints = (target: FollowTarget) => {
  if (target.kind === 'member') {
    const base = `${apiBase}/following/${target.type}`
    return {
      statusUrl: `${base}?${new URLSearchParams({
        targetId: target.targetId,
      })}`,
      addUrl: base,
      addBody: {
        targetId: target.targetId,
        ...(target.sessionTerms ? { sessionTerms: target.sessionTerms } : {}),
      },
      removeUrl: `${base}/${target.targetId}`,
    }
  }

  const base = `${apiBase}/following/combo/${target.combo}`
  const query = new URLSearchParams(
    Object.entries(target.params).map(([key, value]) => [key, String(value)])
  )
  return {
    statusUrl: `${base}?${query}`,
    addUrl: base,
    addBody: {
      ...target.params,
      ...(target.source ? { source: target.source } : {}),
      ...(target.sessionTerms ? { sessionTerms: target.sessionTerms } : {}),
    },
    removeUrl: `${base}?${query}`,
  }
}

const fetchIsFollowing = async (url: string) => {
  const res = await fetch(url)
  if (res.status === 401) return false
  if (!res.ok) throw new Error('Failed to fetch following status')
  const json = await res.json()
  return Array.isArray(json?.data) && json.data.length > 0
}

/** Follow state of a page and the action that toggles it. */
export const useFollow = (target: FollowTarget) => {
  const router = useRouter()
  const { status, userId } = useAuth()
  const { mutate: mutateGlobal } = useSWRConfig()
  const [isPending, setIsPending] = useState(false)
  const { statusUrl, addUrl, addBody, removeUrl } = resolveEndpoints(target)

  // Nothing is followed until the member is signed in. The key carries the
  // member so a status never outlives the account it was read for.
  const { data: followStatus, mutate } = useSWR(
    status === 'authenticated' ? ['follow-status', userId, statusUrl] : null,
    ([, , url]: [string, string | undefined, string]) => fetchIsFollowing(url)
  )
  const isFollowing = followStatus ?? false
  // Choosing POST or DELETE needs the real state: a follow that has not been
  // read yet (or whose lookup failed) would otherwise be re-posted, which
  // resets its saved session scope.
  const isReady = status !== 'authenticated' || followStatus !== undefined
  const isDisabled = isPending || !isReady

  const goToLogin = () => router.push(getLoginUrl())

  const toggle = async () => {
    if (status === 'loading' || isPending) return
    if (status !== 'authenticated') {
      goToLogin()
      return
    }
    if (!isReady) return

    setIsPending(true)
    try {
      const res = isFollowing
        ? await fetch(removeUrl, { method: 'DELETE' })
        : await fetch(addUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(addBody),
          })
      if (res.status === 401) {
        goToLogin()
        return
      }
      // Removing something already gone leaves the page in the wanted state.
      if (!res.ok && !(isFollowing && res.status === 404)) {
        throw new Error(`Failed to update following (${res.status})`)
      }
      await mutate(!isFollowing, { revalidate: false })
      toastr({
        text: isFollowing
          ? `已取消追蹤「${target.title}」`
          : `已追蹤「${target.title}」`,
      })
      // The following page lists the same records.
      await mutateGlobal((key) => Array.isArray(key) && key[0] === 'following')
    } catch (error) {
      console.error('Failed to update following:', error)
    } finally {
      setIsPending(false)
    }
  }

  return { isFollowing, isPending, isDisabled, toggle }
}
