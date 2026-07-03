import type { LngLat } from '@/types'

/**
 * 报警手机号定位测试数据（模拟）
 * 每个手机号对应一个固定定位坐标（哈尔滨道里区不同片区）。
 * 输入手机号后，地图以此坐标为中心绘制 3 公里范围圈。
 */
export interface PhoneLocation {
  /** 完整手机号（作为输入匹配键） */
  phone: string
  /** 脱敏手机号（界面展示） */
  display: string
  /** 定位经度 */
  lng: number
  /** 定位纬度 */
  lat: number
  /** 位置描述 */
  address: string
  /** 运营商 */
  carrier: string
  /** 定位方式（模拟） */
  locateType: string
  /** 定位精度（米，模拟） */
  accuracy: number
}

export const phoneLocations: PhoneLocation[] = [
  {
    phone: '13800001024',
    display: '138****1024',
    lng: 126.622201,
    lat: 45.771336,
    address: '中央大街步行街中段',
    carrier: '中国联通',
    locateType: '手机信令定位',
    accuracy: 300,
  },
  {
    phone: '13900002222',
    display: '139****2222',
    lng: 126.633901,
    lat: 45.768423,
    address: '索菲亚广场',
    carrier: '中国移动',
    locateType: '基站定位',
    accuracy: 500,
  },
  {
    phone: '13700003333',
    display: '137****3333',
    lng: 126.617904,
    lat: 45.779012,
    address: '防洪纪念塔',
    carrier: '中国电信',
    locateType: '手机信令定位',
    accuracy: 300,
  },
  {
    phone: '13600004444',
    display: '136****4444',
    lng: 126.627234,
    lat: 45.775634,
    address: '兆麟公园北门',
    carrier: '中国联通',
    locateType: '基站定位',
    accuracy: 500,
  },
  {
    phone: '13500005555',
    display: '135****5555',
    lng: 126.634234,
    lat: 45.761234,
    address: '哈尔滨站北广场',
    carrier: '中国移动',
    locateType: '手机信令定位',
    accuracy: 800,
  },
  {
    phone: '13400006666',
    display: '134****6666',
    lng: 126.620512,
    lat: 45.765234,
    address: '中央商城',
    carrier: '中国电信',
    locateType: '手机信令定位',
    accuracy: 300,
  },
  // —— 外围区报警点（用于体现不同位置→不同周边摄像头） ——
  {
    phone: '13900007777',
    display: '139****7777',
    lng: 126.6821,
    lat: 45.7601,
    address: '南岗区博物馆广场',
    carrier: '中国移动',
    locateType: '手机信令定位',
    accuracy: 300,
  },
  {
    phone: '13800008888',
    display: '138****8888',
    lng: 126.6512,
    lat: 45.7823,
    address: '道外区靖宇大街',
    carrier: '中国联通',
    locateType: '基站定位',
    accuracy: 500,
  },
  {
    phone: '13700009999',
    display: '137****9999',
    lng: 126.6956,
    lat: 45.7178,
    address: '香坊区乐松广场',
    carrier: '中国电信',
    locateType: '手机信令定位',
    accuracy: 800,
  },
  {
    phone: '13600001234',
    display: '136****1234',
    lng: 126.5801,
    lat: 45.8089,
    address: '松北区世茂大道',
    carrier: '中国移动',
    locateType: '基站定位',
    accuracy: 1000,
  },
]

/** 默认中心点（哈尔滨核心区，未定位时） */
export const DEFAULT_CENTER: LngLat = [126.642464, 45.756967]

/** 查找手机号定位（支持完整号 / 脱敏号 模糊匹配） */
export function findPhoneLocation(input: string): PhoneLocation | undefined {
  const v = input.trim()
  if (!v) return undefined
  return (
    phoneLocations.find((p) => p.phone === v || p.display === v) ??
    phoneLocations.find((p) => p.phone.includes(v) || p.display.includes(v))
  )
}
