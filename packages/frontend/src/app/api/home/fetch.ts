import keystoneFetch from '@/app/api/_graphql/keystone'

export async function fetchHomeData<T>(
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  const { data, errors } = await keystoneFetch<T>(
    JSON.stringify({ query, variables }),
    false
  )
  if (errors?.length) {
    throw new Error(errors.map(({ message }) => message).join('; '))
  }
  if (!data) throw new Error('Missing homepage data')
  return data
}
