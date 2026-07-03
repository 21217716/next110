import type { Phone } from '@/types'

// 模拟报警/周边人员手机号数据
// 注意：rawPhone 仅用于内部审批后逻辑，主界面一律展示脱敏 phone
export const mockPhones: Phone[] = [
  {
    id: 'P001',
    phone: '138****1024',
    rawPhone: '13800001024',
    ownerType: '报警人',
    carrier: '中国联通',
    currentBaseStationId: 'BS001',
    lastActiveTime: '2026-07-02 09:31:22',
    riskTag: '报警主叫号码',
  },
  {
    id: 'P002',
    phone: '156****8721',
    rawPhone: '15600008721',
    ownerType: '周边人员',
    carrier: '中国移动',
    currentBaseStationId: 'BS003',
    lastActiveTime: '2026-07-02 09:32:10',
    riskTag: '时空伴随号码',
  },
  {
    id: 'P003',
    phone: '186****3398',
    rawPhone: '18600003398',
    ownerType: '周边人员',
    carrier: '中国电信',
    currentBaseStationId: 'BS002',
    lastActiveTime: '2026-07-02 09:33:42',
    riskTag: '周边出现号码',
  },
  {
    id: 'P004',
    phone: '130****6619',
    rawPhone: '13000006619',
    ownerType: '周边人员',
    carrier: '中国联通',
    currentBaseStationId: 'BS004',
    lastActiveTime: '2026-07-02 09:35:01',
    riskTag: '重点关注号码',
  },
]
