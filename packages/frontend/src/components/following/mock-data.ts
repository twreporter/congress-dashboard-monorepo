// need to remove after home page api
export const MOCK_AVATAR = 'https://lawmaker.twreporter.org/images/110007.jpg'
export const MOCK_PARTY_AVATAR =
  'https://lawmaker.twreporter.org/images/JISgLBhivHWdd0lB9cWimg.png'

export type MockFollowingPeople = {
  type: 'legislator' | 'councilor'
  avatar: string
  party: string
  name: string
  description: string
  count: number
  latestDate: string
  destrict?: string
}

export const MOCK_PEOPLE_LIST: MockFollowingPeople[] = [
  {
    type: 'legislator',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '王美惠',
    description: '第 11 屆｜嘉義市選舉區',
    count: 5,
    latestDate: '2024/6/1',
  },
  {
    type: 'legislator',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '林思銘',
    description: '第 11 屆｜新竹縣第 2 選舉區',
    count: 8,
    latestDate: '2024/5/29',
  },
  {
    type: 'legislator',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '陳培瑜',
    description: '第 11 屆｜全國不分區',
    count: 12,
    latestDate: '2024/5/25',
  },
  {
    type: 'legislator',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '吳沛憶',
    description: '第 11 屆｜台北市第 3 選舉區',
    count: 6,
    latestDate: '2024/5/21',
  },
  {
    type: 'legislator',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '洪孟楷',
    description: '第 11 屆｜新北市第 1 選舉區',
    count: 9,
    latestDate: '2024/5/18',
  },
  {
    type: 'legislator',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '張雅琳',
    description: '第 11 屆｜全國不分區',
    count: 4,
    latestDate: '2024/5/14',
  },
  {
    type: 'legislator',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '賴士葆',
    description: '第 11 屆｜台北市第 8 選舉區',
    count: 15,
    latestDate: '2024/5/10',
  },
  {
    type: 'legislator',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '邱議瑩',
    description: '第 11 屆｜高雄市第 3 選舉區',
    count: 7,
    latestDate: '2024/5/7',
  },
  {
    type: 'legislator',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '黃捷',
    description: '第 11 屆｜高雄市第 5 選舉區',
    count: 11,
    latestDate: '2024/5/3',
  },
  {
    type: 'legislator',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '范雲',
    description: '第 11 屆｜全國不分區',
    count: 3,
    latestDate: '2024/4/29',
  },
  {
    type: 'councilor',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '苗博雅',
    description: '第 14 屆｜台北市第 6 選區',
    count: 10,
    latestDate: '2024/4/25',
    destrict: '台北市',
  },
  {
    type: 'councilor',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '林亮君',
    description: '第 14 屆｜台北市第 4 選區',
    count: 6,
    latestDate: '2024/4/21',
    destrict: '台北市',
  },
  {
    type: 'councilor',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '陳怡君',
    description: '第 14 屆｜台北市第 2 選區',
    count: 13,
    latestDate: '2024/4/17',
    destrict: '台北市',
  },
  {
    type: 'councilor',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '黃郁芬',
    description: '第 14 屆｜新北市第 7 選區',
    count: 5,
    latestDate: '2024/4/13',
    destrict: '新北市',
  },
  {
    type: 'councilor',
    avatar: MOCK_AVATAR,
    party: MOCK_PARTY_AVATAR,
    name: '張之豪',
    description: '第 14 屆｜基隆市第 1 選區',
    count: 8,
    latestDate: '2024/4/9',
    destrict: '基隆市',
  },
]
