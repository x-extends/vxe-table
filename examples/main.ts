import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

import XEUtils from 'xe-utils'

import VxeUIBase, { VxeUI } from 'vxe-pc-ui'
import 'vxe-pc-ui/lib/style.css'

import enUS from 'vxe-pc-ui/packages/language/en-US'

import VxeUITable from '../packages'
import '../styles/all.scss'

import './style/index.scss'

VxeUI.setI18n('en-US', enUS)

// 模拟用户路由权限数据
const userRouteMaps: Record<string, boolean> = {
  HomePage: true,
  UserManagePage: true,
  SystemManagePage: true
}
// 模拟用户无操作权限数据
const userBtnMaps: Record<string, boolean> = {
  AddUserBtn1: true,
  DeleteUserBtn1: true
}

VxeUI.setConfig({
  // 全局权限码控制方法
  permissionMethod ({ code }) {
    if (userRouteMaps[code]) {
      return {
        // 是否可视
        visible: true,
        // 是否禁用
        disabled: false
      }
    }
    if (userBtnMaps[code]) {
      return {
        // 是否可视
        visible: true,
        // 是否禁用
        disabled: true
      }
    }
    return {
      visible: false,
      disabled: false
    }
  }
})

;(window as any).XEUtils = XEUtils

createApp(App)
  .use(router)
  .use(VxeUIBase)
  .use(VxeUITable)
  .mount('#app')
