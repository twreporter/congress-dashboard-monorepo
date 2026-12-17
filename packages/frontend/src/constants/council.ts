import { CITY } from '@twreporter/congress-dashboard-shared/lib/constants/city'

export const VALID_COUNCILS = [
  CITY.taipei,
  CITY.newTaipei,
  CITY.taoyuan,
  CITY.taichung,
  CITY.tainan,
  CITY.kaohsiung,
] as const

// councils which only link out to the original website, `term` is the term
// in office, update it after the new term takes office (2026-12-25)
export const EXTERNAL_COUNCILS = [
  { city: CITY.penghu, term: 20, link: 'https://www.phcouncil.gov.tw/' },
  { city: CITY.kinmen, term: 8, link: 'https://www.kmcc.gov.tw/' },
  { city: CITY.lienchiang, term: 8, link: 'https://www.mtcc.gov.tw/' },
  { city: CITY.taitung, term: 20, link: 'https://www.taitungcc.gov.tw/index' },
  { city: CITY.hualien, term: 20, link: 'https://www.hlcc.gov.tw/' },
  { city: CITY.yilan, term: 20, link: 'https://www.ilcc.gov.tw/' },
  { city: CITY.pingtung, term: 20, link: 'https://www.ptcc.gov.tw/' },
  {
    city: CITY.chiayiCity,
    term: 11,
    link: 'https://www.cycc.gov.tw/Default.aspx',
  },
  { city: CITY.chiayiCounty, term: 20, link: 'https://www.cyscc.gov.tw/' },
  { city: CITY.yunlin, term: 20, link: 'https://www.ylcc.gov.tw/' },
  { city: CITY.nantou, term: 20, link: 'https://www.ntcc.gov.tw/' },
  { city: CITY.changhua, term: 20, link: 'https://www.chcc.gov.tw/' },
  { city: CITY.miaoli, term: 20, link: 'https://www.mcc.gov.tw/' },
  {
    city: CITY.hsinchuCity,
    term: 11,
    link: 'https://www.hsinchu-cc.gov.tw/tc/index.aspx',
  },
  { city: CITY.hsinchuCounty, term: 20, link: 'https://www.hcc.gov.tw/' },
  { city: CITY.keelung, term: 20, link: 'https://www.kmc.gov.tw/' },
] as const
