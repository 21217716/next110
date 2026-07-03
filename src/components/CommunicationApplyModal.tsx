import { Modal, Form, Input, Select, Tag, Alert, App } from 'antd'
import { useState } from 'react'
import { useUiStore } from '@/stores/uiStore'
import { useAlarmStore } from '@/stores/alarmStore'

const COMPLIANCE =
  '本功能为前端模拟演示数据。实际业务中，通信线索查询必须基于法定职责、审批授权、最小必要、全程留痕原则，不得用于非警务目的。'

/** 通信协查申请弹窗（模拟审批） */
export default function CommunicationApplyModal() {
  const open = useUiStore((u) => u.commsApplyOpen)
  const close = useUiStore((u) => u.closeCommsApply)
  const apply = useAlarmStore((s) => s.applyCommunicationCheck)
  const currentAlarm = useAlarmStore((s) => s.currentAlarm)
  const selectedRadius = useAlarmStore((s) => s.selectedRadius)

  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)
  const { message } = App.useApp()

  const handleOk = async () => {
    try {
      const values = await form.validateFields()
      setSubmitting(true)
      // 模拟审批流：审批中 → 已审批通过 → 完成生成线索
      setTimeout(() => {
        apply(values)
        setSubmitting(false)
        close()
        message.success('协查申请已模拟审批通过，周边时空线索已生成')
      }, 700)
    } catch {
      // 校验未通过
    }
  }

  return (
    <Modal
      title={
        <span className="ca-title">
          通信协查申请 · <Tag color="orange">依法授权查询</Tag>
        </span>
      }
      open={open}
      onCancel={() => {
        if (!submitting) close()
      }}
      onOk={handleOk}
      okText="提交模拟申请"
      cancelText="取消"
      confirmLoading={submitting}
      okButtonProps={{ style: { borderColor: '#00e5ff', color: '#00e5ff' } }}
      width={620}
      destroyOnClose
      className="comms-modal"
    >
      <Alert type="warning" showIcon message="合规提示 · 模拟数据" description={COMPLIANCE} className="ca-compliance" />

      <Form
        form={form}
        layout="vertical"
        initialValues={{
          alarmNo: currentAlarm?.alarmNo ?? '',
          applicant: '指挥中心值班员',
          reason: '围绕本警情开展周边时空线索分析，排查可疑关联号码',
          queryRange: `${currentAlarm?.alarmTime ?? '2026-07-02 09:31'} 至 2026-07-02 10:30`,
          queryRadius: `${selectedRadius / 1000} 公里`,
          objectType: '时空伴随号码 / 周边出现号码',
          approvalStatus: '待审批',
        }}
        className="ca-form"
      >
        <Form.Item label="警情编号" name="alarmNo">
          <Input readOnly className="mono" />
        </Form.Item>
        <Form.Item label="申请人" name="applicant" rules={[{ required: true, message: '请填写申请人' }]}>
          <Input placeholder="依法授权申请人" />
        </Form.Item>
        <Form.Item label="协查原因" name="reason" rules={[{ required: true, message: '请填写协查原因' }]}>
          <Input.TextArea rows={2} placeholder="说明协查的法定必要性" />
        </Form.Item>
        <div className="ca-row">
          <Form.Item label="查询时间段" name="queryRange" style={{ flex: 1 }}>
            <Input />
          </Form.Item>
          <Form.Item label="查询半径" name="queryRadius" style={{ width: 140 }}>
            <Input />
          </Form.Item>
        </div>
        <Form.Item label="查询对象类型" name="objectType">
          <Select
            options={[
              { value: '时空伴随号码 / 周边出现号码', label: '时空伴随号码 / 周边出现号码' },
              { value: '时空伴随号码', label: '时空伴随号码' },
              { value: '周边出现号码', label: '周边出现号码' },
              { value: '重点关注号码', label: '重点关注号码' },
            ]}
          />
        </Form.Item>
        <Form.Item label="审批状态" name="approvalStatus">
          <Select
            disabled
            options={[
              { value: '待审批', label: '待审批' },
              { value: '审批中', label: '审批中' },
              { value: '已审批通过', label: '已审批通过' },
            ]}
          />
        </Form.Item>
        <Alert
          type="info"
          showIcon
          message="风险提示"
          description="查询结果将默认脱敏展示，仅在依法授权与审批留痕后方可查看。本申请全程留痕，不得用于非警务目的。"
          className="ca-risk"
        />
      </Form>
    </Modal>
  )
}
