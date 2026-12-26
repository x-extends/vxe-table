import { CreateElement, VNode, PropType } from 'vue'
import { defineVxeComponent } from '../../../ui/src/comp'
import { VxeUI } from '@vxe-ui/core'
import { formatText, hasEnableConf } from '../../../ui/src/utils'
import { getTpImg, addClass, removeClass, hasControlKey } from '../../../ui/src/dom'
import { createComponentLog } from '../../../ui/src/log'
import XEUtils from 'xe-utils'

import type { VxeTableDefines, VxeTableConstructor, VxeTablePrivateMethods, TableReactData, TableInternalData, VxeColumnPropTypes, VxeTableCustomPanelConstructor, TableCustomPanelReactData, TableCustomPanelInternalData, TableCustomPrivateMethods } from '../../../../types'
import type { VxeButtonDefines, VxeRadioGroupDefines } from 'vxe-pc-ui'

const { errLog } = createComponentLog('table')

const { getI18n, getIcon, permission, renderEmptyElement } = VxeUI

function showDropTip($xeTableCustomPanel: VxeTableCustomPanelConstructor, evnt: DragEvent | MouseEvent, optEl: HTMLElement | null, showLine: boolean, dragPos: string) {
  const customPanelInternalData = $xeTableCustomPanel.internalData

  const bodyWrapperElem = $xeTableCustomPanel.$refs.refBodyWrapperElem as HTMLDivElement
  if (!bodyWrapperElem) {
    return
  }
  const customBodyElem = $xeTableCustomPanel.$refs.refCustomBodyElem as HTMLDivElement
  if (!customBodyElem) {
    return
  }
  const { prevDragToChild } = customPanelInternalData
  const bodyWrapperRect = bodyWrapperElem.getBoundingClientRect()
  const customBodyRect = customBodyElem.getBoundingClientRect()
  const dragLineEl = $xeTableCustomPanel.$refs.refDragLineElem as HTMLDivElement
  if (optEl) {
    if (dragLineEl) {
      if (showLine) {
        const optRect = optEl.getBoundingClientRect()
        dragLineEl.style.display = 'block'
        dragLineEl.style.left = `${Math.max(0, customBodyRect.x - bodyWrapperRect.x)}px`
        dragLineEl.style.top = `${Math.max(1, optRect.y + bodyWrapperElem.scrollTop - bodyWrapperRect.y)}px`
        dragLineEl.style.height = `${optRect.height}px`
        dragLineEl.style.width = `${optRect.width}px`
        dragLineEl.setAttribute('drag-pos', dragPos)
        dragLineEl.setAttribute('drag-to-child', prevDragToChild ? 'y' : 'n')
      } else {
        dragLineEl.style.display = ''
      }
    }
  } else {
    if (dragLineEl) {
      dragLineEl.style.display = 'none'
    }
  }
  const dragTipEl = $xeTableCustomPanel.$refs.refDragTipElem as HTMLDivElement
  if (dragTipEl) {
    dragTipEl.style.display = 'block'
    dragTipEl.style.top = `${Math.min(bodyWrapperElem.clientHeight + bodyWrapperElem.scrollTop - dragTipEl.clientHeight, evnt.clientY + bodyWrapperElem.scrollTop - bodyWrapperRect.y)}px`
    dragTipEl.style.left = `${Math.min(bodyWrapperElem.clientWidth + bodyWrapperElem.scrollLeft - dragTipEl.clientWidth, evnt.clientX + bodyWrapperElem.scrollLeft - bodyWrapperRect.x)}px`
    dragTipEl.setAttribute('drag-status', showLine ? (prevDragToChild ? 'sub' : 'normal') : 'disabled')
  }
}

function hideDropTip($xeTableCustomPanel: VxeTableCustomPanelConstructor) {
  const dragTipEl = $xeTableCustomPanel.$refs.refDragTipElem as HTMLDivElement
  const dragLineEl = $xeTableCustomPanel.$refs.refDragLineElem as HTMLDivElement
  if (dragTipEl) {
    dragTipEl.style.display = ''
  }
  if (dragLineEl) {
    dragLineEl.style.display = ''
  }
}

function createInternalData(): TableCustomPanelInternalData {
  return {
    // teleportTo: undefined,
    // prevDragCol: undefined,
    // prevDragGroupField: undefined,
    // prevDragAggFnColid: undefined,
    // prevDragToChild: false,
    // prevDragPos: null,
    // customDragTime: null
  }
}

export default /* define-vxe-component start */ defineVxeComponent({
  name: 'VxeTableCustomPanel',
  props: {
    customStore: {
      type: Object as PropType<VxeTableDefines.VxeTableCustomStoreObj>,
      default: () => ({}) as VxeTableDefines.VxeTableCustomStoreObj
    }
  },
  provide() {
    const $xeTableCustomPanel = this

    return {
      $xeTableCustomPanel
    }
  },
  inject: {
    $xeTable: {
      default: null
    }
  },
  data() {
    const reactData: TableCustomPanelReactData = {
      dragCol: null,
      dragGroupField: null,
      dragAggFnCol: null,
      dragTipText: ''
    }

    return {
      ...({} as {
        internalData: TableCustomPanelInternalData
      }),
      reactData
    }
  },
  computed: {
    ...({} as {
      $xeTable(): VxeTableConstructor & VxeTablePrivateMethods
    })
  },
  created() {
    const $xeTableCustomPanel = this

    const VxeUIModalComponent = VxeUI.getComponent('VxeModal')
    const VxeUIDrawerComponent = VxeUI.getComponent('VxeDrawer')
    const VxeUIButtonComponent = VxeUI.getComponent('VxeButton')
    const VxeUINumberInputComponent = VxeUI.getComponent('VxeNumberInput')
    const VxeUIRadioGroupComponent = VxeUI.getComponent('VxeRadioGroup')

    $xeTableCustomPanel.internalData = createInternalData()

    $xeTableCustomPanel.$nextTick(() => {
      const $xeTable = $xeTableCustomPanel.$xeTable as VxeTableConstructor & VxeTablePrivateMethods

      const { customOpts } = $xeTable
      const { mode } = customOpts
      if (!VxeUIModalComponent && mode === 'modal') {
        errLog('vxe.error.reqComp', ['vxe-modal'])
      }
      if (!VxeUIDrawerComponent && mode === 'drawer') {
        errLog('vxe.error.reqComp', ['vxe-drawer'])
      }
      if (!VxeUIButtonComponent) {
        errLog('vxe.error.reqComp', ['vxe-button'])
      }
      if (!VxeUINumberInputComponent) {
        errLog('vxe.error.reqComp', ['vxe-number-input'])
      }
      if (!VxeUIRadioGroupComponent) {
        errLog('vxe.error.reqComp', ['vxe-radio-group'])
      }
    })
  },
  beforeDestroy() {
    const $xeTableCustomPanel = this
    const customPanelInternalData = $xeTableCustomPanel.internalData

    const { customDragTime } = customPanelInternalData
    if (customDragTime) {
      clearTimeout(customDragTime)
    }
    XEUtils.assign(customPanelInternalData, createInternalData())
  },
  methods: {
    handleWrapperMouseenterEvent(evnt: any) {
      const $xeTableCustomPanel = this
      const props = $xeTableCustomPanel
      const $xeTable = $xeTableCustomPanel.$xeTable

      const { customStore } = props
      customStore.activeWrapper = true
      $xeTable.customOpenEvent(evnt)
    },
    handleWrapperMouseleaveEvent(evnt: any) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable
      const props = $xeTableCustomPanel

      const { customStore } = props
      customStore.activeWrapper = false
      setTimeout(() => {
        if (!customStore.activeBtn && !customStore.activeWrapper) {
          $xeTable.customCloseEvent(evnt)
        }
      }, 300)
    },
    getStoreData() {
      return {}
    },
    confirmCustomEvent({ $event }: VxeButtonDefines.ClickEventParams) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      tableReactData.isCustomStatus = true
      $xeTable.saveCustom()
      $xeTable.closeCustom()
      $xeTable.emitCustomEvent('confirm', $event)
      $xeTable.dispatchEvent('custom-confirm', {}, $event)
      $xeTable.emitCustomEvent('close', $event)
      $xeTable.dispatchEvent('custom-close', {}, $event)
    },
    cancelCloseEvent({ $event }: VxeButtonDefines.ClickEventParams) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable

      $xeTable.closeCustom()
      $xeTable.emitCustomEvent('close', $event)
      $xeTable.dispatchEvent('custom-close', {}, $event)
    },
    cancelCustomEvent({ $event }: VxeButtonDefines.ClickEventParams) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable

      $xeTable.cancelCustom()
      $xeTable.closeCustom()
      $xeTable.emitCustomEvent('cancel', $event)
      $xeTable.dispatchEvent('custom-cancel', {}, $event)
      $xeTable.emitCustomEvent('close', $event)
      $xeTable.dispatchEvent('custom-close', {}, $event)
    },
    handleResetCustomEvent(evnt: Event) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable

      $xeTable.resetCustom(true)
      $xeTable.closeCustom()
      $xeTable.emitCustomEvent('reset', evnt)
      $xeTable.dispatchEvent('custom-reset', {}, evnt)
      $xeTable.emitCustomEvent('close', evnt)
      $xeTable.dispatchEvent('custom-close', {}, evnt)
    },
    resetCustomEvent(evnt: Event) {
      if (VxeUI.modal) {
        VxeUI.modal
          .confirm({
            content: getI18n('vxe.custom.cstmConfirmRestore'),
            className: 'vxe-table--ignore-clear',
            escClosable: true
          })
          .then((type) => {
            if (type === 'confirm') {
              this.handleResetCustomEvent(evnt)
            }
          })
      } else {
        this.handleResetCustomEvent(evnt)
      }
    },
    handleOptionCheck(column: VxeTableDefines.ColumnInfo) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const { customColumnList } = tableReactData
      const matchObj = XEUtils.findTree(customColumnList, (item) => item === column)
      if (matchObj && matchObj.parent) {
        const { parent: parentItem } = matchObj
        if (parentItem.children && parentItem.children.length) {
          parentItem.renderVisible = parentItem.children.every((column) => column.renderVisible)
          parentItem.halfVisible = !parentItem.renderVisible && parentItem.children.some((column) => column.renderVisible || column.halfVisible)
          this.handleOptionCheck(parentItem)
        }
      }
    },
    changeCheckboxOption(column: VxeTableDefines.ColumnInfo, evnt: MouseEvent) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const isChecked = !column.renderVisible
      const customOpts = $xeTable.computeCustomOpts
      if (customOpts.immediate) {
        XEUtils.eachTree([column], (item) => {
          item.visible = isChecked
          item.renderVisible = isChecked
          item.halfVisible = false
        })
        tableReactData.isCustomStatus = true
        $xeTable.handleCustom()
        $xeTable.saveCustomStore('update:visible')
      } else {
        XEUtils.eachTree([column], (item) => {
          item.renderVisible = isChecked
          item.halfVisible = false
        })
      }
      this.handleOptionCheck(column)
      $xeTable.checkCustomStatus()
      $xeTable.dispatchEvent('custom-visible-change', { column, checked: isChecked }, evnt)
    },
    changeColumnWidth(column: VxeTableDefines.ColumnInfo) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const customOpts = $xeTable.computeCustomOpts
      if (customOpts.immediate) {
        if (column.renderResizeWidth !== column.renderWidth) {
          column.resizeWidth = column.renderResizeWidth
          column.renderWidth = column.renderResizeWidth
          tableReactData.isCustomStatus = true
          $xeTable.handleCustom()
          $xeTable.saveCustomStore('update:width')
        }
      }
    },
    changeFixedOption(column: VxeTableDefines.ColumnInfo, colFixed: VxeColumnPropTypes.Fixed, evnt: Event) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const isMaxFixedColumn = $xeTable.computeIsMaxFixedColumn
      const customOpts = $xeTable.computeCustomOpts
      let targetFixed: VxeColumnPropTypes.Fixed = null
      if (customOpts.immediate) {
        if (column.renderFixed === colFixed) {
          targetFixed = ''
          XEUtils.eachTree([column], (col) => {
            col.fixed = ''
            col.renderFixed = ''
          })
        } else {
          if (!isMaxFixedColumn || column.renderFixed) {
            targetFixed = colFixed
            XEUtils.eachTree([column], (col) => {
              col.fixed = colFixed
              col.renderFixed = colFixed
            })
          }
        }
        tableReactData.isCustomStatus = true
        $xeTable.handleCustom()
        $xeTable.saveCustomStore('update:fixed')
      } else {
        if (column.renderFixed === colFixed) {
          targetFixed = ''
          XEUtils.eachTree([column], (col) => {
            col.renderFixed = ''
          })
        } else {
          if (!isMaxFixedColumn || column.renderFixed) {
            targetFixed = colFixed
            XEUtils.eachTree([column], (col) => {
              col.renderFixed = colFixed
            })
          }
        }
      }
      if (targetFixed !== null) {
        $xeTable.dispatchEvent('custom-fixed-change', { column, fixed: targetFixed }, evnt)
      }
    },
    changeAlignOption(
      column: VxeTableDefines.ColumnInfo,
      targetAlign: VxeColumnPropTypes.Align,
      colProperty: 'align' | 'headerAlign' | 'footerAlign',
      renderProperty: 'renderAlign' | 'renderHeaderAlign' | 'renderFooterAlign',
      eName: 'custom-align-change' | 'custom-header-align-change' | 'custom-footer-align-change',
      evnt: Event
    ) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const customOpts = $xeTable.computeCustomOpts
      if (customOpts.immediate) {
        column[colProperty] = targetAlign
        column[renderProperty] = targetAlign
        tableReactData.isCustomStatus = true
        $xeTable.handleCustom()
        $xeTable.saveCustomStore(`update:${colProperty}`)
      } else {
        column[renderProperty] = targetAlign
      }
      $xeTable.dispatchEvent(eName, { column, [colProperty]: targetAlign }, evnt)
    },
    allOptionEvent(evnt: MouseEvent) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const { customStore } = tableReactData
      const isAll = !customStore.isAll
      $xeTable.toggleCustomAllCheckbox()
      $xeTable.dispatchEvent('custom-visible-all', { checked: isAll }, evnt)
    },
    updateColDropTipContent() {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable
      const customPanelReactData = $xeTableCustomPanel.reactData

      const { dragCol } = customPanelReactData
      const columnDragOpts = $xeTable.computeColumnDragOpts
      const { tooltipMethod } = columnDragOpts
      let tipContent = ''
      if (tooltipMethod) {
        const dtParams = {
          $table: $xeTable,
          column: dragCol as VxeTableDefines.ColumnInfo
        }
        tipContent = `${tooltipMethod(dtParams) || ''}`
      } else {
        tipContent = getI18n('vxe.custom.cstmDragTarget', [dragCol && dragCol.type !== 'html' ? dragCol.getTitle() : ''])
      }
      customPanelReactData.dragTipText = tipContent
    },
    sortMousedownEvent(evnt: MouseEvent) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable
      const customPanelReactData = $xeTableCustomPanel.reactData

      const btnEl = evnt.currentTarget as HTMLElement
      const cellEl = btnEl.parentElement as HTMLElement
      const tdEl = cellEl.parentElement as HTMLElement
      const trEl = tdEl.parentElement as HTMLElement
      const colid = trEl.getAttribute('colid')
      const column = $xeTable.getColumnById(colid)
      trEl.draggable = true
      customPanelReactData.dragCol = column
      customPanelReactData.dragGroupField = null
      customPanelReactData.dragAggFnCol = null
      this.updateColDropTipContent()
      addClass(trEl, 'active--drag-origin')
    },
    sortMouseupEvent(evnt: MouseEvent) {
      const $xeTableCustomPanel = this as unknown as VxeTableCustomPanelConstructor
      const customPanelReactData = $xeTableCustomPanel.reactData

      const btnEl = evnt.currentTarget as HTMLElement
      const cellEl = btnEl.parentElement as HTMLElement
      const tdEl = cellEl.parentElement as HTMLElement
      const trEl = tdEl.parentElement as HTMLElement
      hideDropTip($xeTableCustomPanel)
      trEl.draggable = false
      customPanelReactData.dragCol = null
      customPanelReactData.dragGroupField = null
      customPanelReactData.dragAggFnCol = null
      removeClass(trEl, 'active--drag-origin')
    },
    sortDragstartEvent(evnt: DragEvent) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData
      const customPanelInternalData = $xeTableCustomPanel.internalData

      const { customDragTime } = customPanelInternalData
      if (evnt.dataTransfer) {
        evnt.dataTransfer.setDragImage(getTpImg(), 0, 0)
      }
      if (customDragTime) {
        clearTimeout(customDragTime)
      }
      tableReactData.isCustomDragStatus = true
      customPanelInternalData.prevDragGroupField = null
      customPanelInternalData.prevDragAggFnColid = null
    },
    sortDragendEvent(evnt: DragEvent) {
      const $xeTableCustomPanel = this as unknown as VxeTableCustomPanelConstructor & TableCustomPrivateMethods
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableProps = $xeTable
      const tableReactData = $xeTable as unknown as TableReactData
      const tableInternalData = $xeTable as unknown as TableInternalData
      const customPanelReactData = $xeTableCustomPanel.reactData
      const customPanelInternalData = $xeTableCustomPanel.internalData

      const { mouseConfig } = tableProps
      const { customColumnList } = tableReactData
      const { collectColumn } = tableInternalData
      const customOpts = $xeTable.computeCustomOpts
      const mouseOpts = $xeTable.computeMouseOpts
      const { immediate } = customOpts
      const trEl = evnt.currentTarget as HTMLElement
      const columnDragOpts = $xeTable.computeColumnDragOpts
      const { isCrossDrag, isPeerDrag, isSelfToChildDrag, isToChildDrag, dragEndMethod } = columnDragOpts
      const { dragCol } = customPanelReactData
      const { prevDragCol, prevDragGroupField, prevDragAggFnColid, prevDragPos, prevDragToChild } = customPanelInternalData
      const dragOffsetIndex = prevDragPos === 'bottom' ? 1 : 0

      if (prevDragGroupField || prevDragAggFnColid) {
        if ($xeTable.handlePivotTableAggPanelDgedEvent) {
          $xeTable.handlePivotTableAggPanelDgedEvent(evnt)
        }
      } else if (prevDragCol && dragCol) {
        // 判断是否有拖动
        if (prevDragCol !== dragCol) {
          const dragColumn: VxeTableDefines.ColumnInfo = dragCol
          const newColumn: VxeTableDefines.ColumnInfo = prevDragCol
          Promise.resolve(
            dragEndMethod
              ? dragEndMethod({
                oldColumn: dragColumn,
                newColumn,
                dragColumn,
                dragPos: prevDragPos as any,
                dragToChild: !!prevDragToChild,
                offsetIndex: dragOffsetIndex
              })
              : true
          )
            .then((status) => {
              if (!status) {
                return
              }

              let oafIndex = -1
              let nafIndex = -1

              const oldAllMaps: Record<string, any> = {}
              XEUtils.eachTree([dragColumn], (column) => {
                oldAllMaps[column.id] = column
              })

              let isSelfToChildStatus = false

              // 只有实时拖拽支持跨层级
              if (immediate) {
                if (dragColumn.parentId && newColumn.parentId) {
                  // 子到子

                  if (isPeerDrag && !isCrossDrag) {
                    if (dragColumn.parentId !== newColumn.parentId) {
                      // 非同级
                      return
                    }
                  } else {
                    if (!isCrossDrag) {
                      return
                    }

                    if (oldAllMaps[newColumn.id]) {
                      isSelfToChildStatus = true
                      if (!(isCrossDrag && isSelfToChildDrag)) {
                        if (VxeUI.modal) {
                          VxeUI.modal.message({
                            status: 'error',
                            content: getI18n('vxe.error.treeDragChild')
                          })
                        }
                        return
                      }
                    }
                  }
                } else if (dragColumn.parentId) {
                  // 子到根

                  if (!isCrossDrag) {
                    return
                  }
                } else if (newColumn.parentId) {
                  // 根到子

                  if (!isCrossDrag) {
                    return
                  }
                  if (oldAllMaps[newColumn.id]) {
                    isSelfToChildStatus = true
                    if (!(isCrossDrag && isSelfToChildDrag)) {
                      if (VxeUI.modal) {
                        VxeUI.modal.message({
                          status: 'error',
                          content: getI18n('vxe.error.treeDragChild')
                        })
                      }
                      return
                    }
                  }
                } else {
                  // 根到根
                }

                const oldewMatchRest = XEUtils.findTree(collectColumn as VxeTableDefines.ColumnInfo[], (item) => item.id === dragColumn.id)

                // 改变层级
                if (isSelfToChildStatus && isCrossDrag && isSelfToChildDrag) {
                  if (oldewMatchRest) {
                    const { items: oCols, index: oIndex } = oldewMatchRest
                    const childList = dragColumn.children || []
                    childList.forEach((column) => {
                      column.parentId = dragColumn.parentId
                    })
                    oCols.splice(oIndex, 1, ...childList)
                    dragColumn.children = []
                  }
                } else {
                  if (oldewMatchRest) {
                    const { items: oCols, index: oIndex, parent: oParent } = oldewMatchRest
                    oCols.splice(oIndex, 1)
                    if (!oParent) {
                      oafIndex = oIndex
                    }
                  }
                }

                const newMatchRest = XEUtils.findTree(collectColumn as VxeTableDefines.ColumnInfo[], (item) => item.id === newColumn.id)
                if (newMatchRest) {
                  const { items: nCols, index: nIndex, parent: nParent } = newMatchRest
                  // 转子级
                  if (isCrossDrag && isToChildDrag && prevDragToChild) {
                    dragColumn.parentId = newColumn.id
                    newColumn.children = (newColumn.children || []).concat([dragColumn])
                  } else {
                    dragColumn.parentId = newColumn.parentId
                    nCols.splice(nIndex + dragOffsetIndex, 0, dragColumn)
                  }
                  if (!nParent) {
                    nafIndex = nIndex
                  }
                }

                XEUtils.eachTree(collectColumn, (column, index, items, path, parentItem) => {
                  if (!parentItem) {
                    const sortIndex = index + 1
                    column.renderSortNumber = sortIndex
                  }
                })
              } else {
                oafIndex = XEUtils.findIndexOf(customColumnList, (item) => item.id === dragColumn.id)
                customColumnList.splice(oafIndex, 1)

                nafIndex = XEUtils.findIndexOf(customColumnList, (item) => item.id === newColumn.id)
                customColumnList.splice(nafIndex + dragOffsetIndex, 0, dragColumn)
              }

              if (hasEnableConf(mouseConfig, mouseOpts)) {
                if ($xeTable.clearSelected) {
                  $xeTable.clearSelected()
                }
                if ($xeTable.clearCellAreas) {
                  $xeTable.clearCellAreas()
                  $xeTable.clearCopyCellArea()
                }
              }

              const csParams = {
                oldColumn: dragColumn,
                newColumn,
                dragColumn,
                dragPos: prevDragPos,
                offsetIndex: dragOffsetIndex,
                _index: {
                  newIndex: nafIndex,
                  oldIndex: oafIndex
                }
              }
              $xeTable.dispatchEvent('custom-sort-change', csParams, evnt)
              $xeTable.dispatchEvent('column-dragend', csParams, evnt)

              if (immediate) {
                tableReactData.customColumnList = collectColumn.slice(0)
                $xeTable.handleColDragSwapColumn()
              }
              $xeTableCustomPanel.clearDragAnimateStatus()
            })
            .catch(() => {})
        }
      }

      hideDropTip($xeTableCustomPanel)
      customPanelReactData.dragCol = null
      customPanelReactData.dragGroupField = null
      customPanelReactData.dragAggFnCol = null
      customPanelInternalData.prevDragGroupField = null
      customPanelInternalData.prevDragAggFnColid = null
      trEl.draggable = false
      trEl.removeAttribute('drag-pos')
      removeClass(trEl, 'active--drag-target')
      removeClass(trEl, 'active--drag-origin')
    },
    sortDragoverEvent(evnt: DragEvent) {
      const $xeTableCustomPanel = this as unknown as VxeTableCustomPanelConstructor
      const $xeTable = $xeTableCustomPanel.$xeTable
      const customPanelReactData = $xeTableCustomPanel.reactData
      const customPanelInternalData = $xeTableCustomPanel.internalData

      const { dragCol } = customPanelReactData
      const customOpts = $xeTable.computeCustomOpts
      const { showSortDragButton, allowSort, immediate } = customOpts
      const columnDragOpts = $xeTable.computeColumnDragOpts
      const { isCrossDrag, isPeerDrag, isToChildDrag } = columnDragOpts
      const optEl = evnt.currentTarget as HTMLElement
      const isControlKey = hasControlKey(evnt)
      const colid = optEl.getAttribute('colid')
      const column = $xeTable.getColumnById(colid)
      customPanelInternalData.prevDragGroupField = null
      customPanelInternalData.prevDragAggFnColid = null
      // 是否移入有效列
      if (column && (isCrossDrag || isPeerDrag || column.level === 1)) {
        evnt.preventDefault()
        const offsetY = evnt.clientY - optEl.getBoundingClientRect().y
        const dragPos = offsetY < optEl.clientHeight / 2 ? 'top' : 'bottom'
        if (
          !dragCol ||
          !(showSortDragButton && allowSort) ||
          (dragCol && dragCol.id === column.id) ||
          (!isCrossDrag && (isPeerDrag ? dragCol.parentId !== column.parentId : column.level > 1)) ||
          (!immediate && column.level > 1) ||
          (!isCrossDrag && (isPeerDrag ? dragCol.parentId !== column.parentId : dragCol.level > 1)) ||
          (!immediate && dragCol.level > 1)
        ) {
          showDropTip($xeTableCustomPanel, evnt, optEl, false, dragPos)
          return
        }
        customPanelInternalData.prevDragToChild = !!(isCrossDrag && isToChildDrag && isControlKey && immediate)
        customPanelInternalData.prevDragCol = column
        customPanelInternalData.prevDragPos = dragPos
        showDropTip($xeTableCustomPanel, evnt, optEl, true, dragPos)
      }
    },
    clearDragAnimateStatus() {
      const $xeTableCustomPanel = this as unknown as VxeTableCustomPanelConstructor & TableCustomPrivateMethods
      const $xeTable = $xeTableCustomPanel.$xeTable
      const customPanelInternalData = $xeTableCustomPanel.internalData
      const tableReactData = $xeTable as unknown as TableReactData

      customPanelInternalData.customDragTime = setTimeout(() => {
        tableReactData.isCustomDragStatus = false
        customPanelInternalData.customDragTime = undefined
      }, 350)
    },
    sortMoveUpEvent(evntParame: VxeButtonDefines.ClickEventParams, column: VxeTableDefines.ColumnInfo) {
      const $xeTableCustomPanel = this as unknown as VxeTableCustomPanelConstructor & TableCustomPrivateMethods
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const { customColumnList } = tableReactData
      const matchObj = XEUtils.findTree(customColumnList, (item) => item === column)
      if (matchObj) {
        const { item, items, index } = matchObj
        if (index > 0) {
          tableReactData.isCustomDragStatus = true
          $xeTableCustomPanel.$nextTick(() => {
            items.splice(index, 1)
            items.splice(index - 1, 0, item)
            $xeTableCustomPanel.clearDragAnimateStatus()
          })
        }
      }
    },
    sortMoveDnEvent(evntParame: VxeButtonDefines.ClickEventParams, column: VxeTableDefines.ColumnInfo) {
      const $xeTableCustomPanel = this as unknown as VxeTableCustomPanelConstructor & TableCustomPrivateMethods
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const { customColumnList } = tableReactData
      const matchObj = XEUtils.findTree(customColumnList, (item) => item === column)
      if (matchObj) {
        const { item, items, index } = matchObj
        if (index < items.length - 1) {
          tableReactData.isCustomDragStatus = true
          $xeTableCustomPanel.$nextTick(() => {
            items.splice(index, 1)
            items.splice(index + 1, 0, item)
            $xeTableCustomPanel.clearDragAnimateStatus()
          })
        }
      }
    },
    sortMoveTopEvent(evntParame: VxeButtonDefines.ClickEventParams, column: VxeTableDefines.ColumnInfo) {
      const $xeTableCustomPanel = this as unknown as VxeTableCustomPanelConstructor & TableCustomPrivateMethods
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const { customColumnList } = tableReactData
      const matchObj = XEUtils.findTree(customColumnList, (item) => item === column)
      if (matchObj) {
        const { item, items, index, parent: parentItem } = matchObj
        if (parentItem || index > 0) {
          tableReactData.isCustomDragStatus = true
          $xeTableCustomPanel.$nextTick(() => {
            item.parentId = null
            items.splice(index, 1)
            customColumnList.unshift(item)
            $xeTableCustomPanel.clearDragAnimateStatus()
          })
        }
      }
    },
    sortMoveBottomEvent(evntParame: VxeButtonDefines.ClickEventParams, column: VxeTableDefines.ColumnInfo) {
      const $xeTableCustomPanel = this as unknown as VxeTableCustomPanelConstructor & TableCustomPrivateMethods
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const { customColumnList } = tableReactData
      const matchObj = XEUtils.findTree(customColumnList, (item) => item === column)
      if (matchObj) {
        const { item, items, index, parent: parentItem } = matchObj
        if (parentItem || index < items.length - 1) {
          tableReactData.isCustomDragStatus = true
          $xeTableCustomPanel.$nextTick(() => {
            item.parentId = null
            items.splice(index, 1)
            customColumnList.push(item)
            $xeTableCustomPanel.clearDragAnimateStatus()
          })
        }
      }
    },

    renderDragTip(h: CreateElement) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable
      const customPanelReactData = $xeTableCustomPanel.reactData

      const { dragTipText } = customPanelReactData
      const columnDragOpts = $xeTable.computeColumnDragOpts
      return h('div', {}, [
        h('div', {
          ref: 'refDragLineElem',
          class: [
            'vxe-table-custom-popup--drag-line',
            {
              'is--guides': columnDragOpts.showGuidesStatus
            }
          ]
        }),
        h(
          'div',
          {
            ref: 'refDragTipElem',
            class: 'vxe-table-custom-popup--drag-tip'
          },
          [
            h(
              'div',
              {
                class: 'vxe-table-custom-popup--drag-tip-wrapper'
              },
              [
                h(
                  'div',
                  {
                    class: 'vxe-table-custom-popup--drag-tip-status'
                  },
                  [
                    h('span', {
                      class: ['vxe-table-custom-popup--drag-tip-normal-status', getIcon().TABLE_DRAG_STATUS_ROW]
                    }),
                    h('span', {
                      class: ['vxe-table-custom-popup--drag-tip-sub-status', getIcon().TABLE_DRAG_STATUS_SUB_ROW]
                    }),
                    h('span', {
                      class: ['vxe-table-custom-popup--drag-tip-group-status', getIcon().TABLE_DRAG_STATUS_AGG_GROUP]
                    }),
                    h('span', {
                      class: ['vxe-table-custom-popup--drag-tip-values-status', getIcon().TABLE_DRAG_STATUS_AGG_VALUES]
                    }),
                    h('span', {
                      class: ['vxe-table-custom-popup--drag-tip-disabled-status', getIcon().TABLE_DRAG_DISABLED]
                    })
                  ]
                ),
                h(
                  'div',
                  {
                    class: 'vxe-table-custom-popup--drag-tip-content'
                  },
                  `${dragTipText || ''}`
                )
              ]
            )
          ]
        )
      ])
    },
    renderSimplePanel(h: CreateElement) {
      const VxeUIButtonComponent = VxeUI.getComponent('VxeButton')

      const $xeTableCustomPanel = this
      const props = $xeTableCustomPanel
      const $xeTable = $xeTableCustomPanel.$xeTable

      const tableProps = $xeTable
      const tableReactData = $xeTable as unknown as TableReactData
      const $xeGrid = $xeTable.$xeGrid
      const $xeGantt = $xeTable.$xeGantt

      const { customStore } = props
      const { treeConfig, rowGroupConfig, aggregateConfig } = tableProps
      const { isCustomStatus, customColumnList, isCustomDragStatus } = tableReactData
      const customOpts = $xeTable.computeCustomOpts
      const columnDragOpts = $xeTable.computeColumnDragOpts
      const { defPopupStyle } = customStore
      const { immediate, checkMethod, visibleMethod, allowVisible, allowSort, allowFixed, allowGroup, allowValues, trigger, placement, showSortDragButton, showSortMoveButton, showSortPutButton } = customOpts
      const isMaxFixedColumn = $xeTable.computeIsMaxFixedColumn
      const vSize = $xeTable.computeSize
      const { isCrossDrag, isPeerDrag } = columnDragOpts
      const slots = customOpts.slots || {}
      const headerSlot = slots.header
      const topSlot = slots.top
      const bottomSlot = slots.bottom
      const defaultSlot = slots.default
      const footerSlot = slots.footer
      const colVNs: any[] = []
      const customWrapperOns: any = {}
      const isAllChecked = customStore.isAll
      const isAllIndeterminate = customStore.isIndeterminate
      // hover 触发
      if (trigger === 'hover') {
        customWrapperOns.mouseenter = $xeTableCustomPanel.handleWrapperMouseenterEvent
        customWrapperOns.mouseleave = $xeTableCustomPanel.handleWrapperMouseleaveEvent
      }
      const params = {
        $table: $xeTable,
        $grid: $xeGrid,
        $gantt: $xeGantt,
        columns: customColumnList,
        isAllChecked,
        isAllIndeterminate,
        isCustomStatus
      }
      XEUtils.eachTree(customColumnList, (column, index, items, path, parentItem) => {
        const { permissionCode } = column
        const isVisible = (!permissionCode || permission.checkVisible(permissionCode)) && (visibleMethod ? visibleMethod({ $table: $xeTable, column }) : true)
        if (isVisible) {
          const isChecked = column.renderVisible
          const isIndeterminate = column.halfVisible
          const isColGroup = column.children && column.children.length
          const colTitle = formatText(column.getTitle(), 1)
          const isDisabled = checkMethod ? !checkMethod({ $table: $xeTable, column }) : false
          const isHidden = !isChecked
          const showSortBtn = (isCrossDrag || isPeerDrag ? immediate : false) || column.level === 1
          colVNs.push(
            h(
              'li',
              {
                key: column.id,
                attrs: {
                  colid: column.id
                },
                class: [
                  'vxe-table-custom--option',
                  `level--${column.level}`,
                  {
                    'is--hidden': isDisabled || isHidden,
                    'is--group': isColGroup
                  }
                ],
                on: {
                  dragstart: $xeTableCustomPanel.sortDragstartEvent,
                  dragend: $xeTableCustomPanel.sortDragendEvent,
                  dragover: $xeTableCustomPanel.sortDragoverEvent
                }
              },
              [
                allowVisible
                  ? h(
                    'div',
                    {
                      class: [
                        'vxe-table-custom--checkbox-option',
                        {
                          'is--checked': isChecked,
                          'is--indeterminate': isIndeterminate,
                          'is--disabled': isDisabled
                        }
                      ],
                      attrs: {
                        title: getI18n('vxe.custom.setting.colVisible')
                      },
                      on: {
                        click: (evnt: MouseEvent) => {
                          if (!isDisabled) {
                            $xeTableCustomPanel.changeCheckboxOption(column, evnt)
                          }
                        }
                      }
                    },
                    [
                      h('span', {
                        class: ['vxe-checkbox--icon', isIndeterminate ? getIcon().TABLE_CHECKBOX_INDETERMINATE : isChecked ? getIcon().TABLE_CHECKBOX_CHECKED : getIcon().TABLE_CHECKBOX_UNCHECKED]
                      })
                    ]
                  )
                  : renderEmptyElement($xeTable),
                h(
                  'div',
                  {
                    class: 'vxe-table-custom--name-option'
                  },
                  [
                    (allowSort && showSortDragButton) || allowGroup || allowValues
                      ? showSortBtn || ((allowGroup || allowValues) && !isColGroup)
                        ? h(
                          'div',
                          {
                            class: 'vxe-table-custom--sort-option'
                          },
                          [
                            h(
                              'span',
                              {
                                class: [
                                  'vxe-table-custom--sort-btn',
                                  {
                                    'is--disabled': isHidden
                                  }
                                ],
                                attrs: {
                                  title: getI18n('vxe.custom.setting.sortHelpTip')
                                },
                                on: isHidden
                                  ? {}
                                  : {
                                      mousedown: $xeTableCustomPanel.sortMousedownEvent,
                                      mouseup: $xeTableCustomPanel.sortMouseupEvent
                                    }
                              },
                              [
                                h('i', {
                                  class: getIcon().TABLE_CUSTOM_SORT
                                })
                              ]
                            )
                          ]
                        )
                        : renderEmptyElement($xeTable)
                      : renderEmptyElement($xeTable),
                    column.type === 'html'
                      ? h('div', {
                        key: '1',
                        class: 'vxe-table-custom--checkbox-label',
                        domProps: {
                          innerHTML: colTitle
                        }
                      })
                      : h(
                        'div',
                        {
                          key: '0',
                          class: 'vxe-table-custom--checkbox-label',
                          attrs: {
                            title: colTitle
                          }
                        },
                        colTitle
                      )
                  ]
                ),
                showSortBtn && (showSortMoveButton || showSortPutButton)
                  ? h(
                    'div',
                    {
                      class: 'vxe-table-custom--move-btn-option'
                    },
                    VxeUIButtonComponent
                      ? [
                          showSortMoveButton
                            ? h(VxeUIButtonComponent, {
                              props: {
                                mode: 'text',
                                icon: 'vxe-icon-arrows-up',
                                title: getI18n('vxe.custom.setting.moveUpTitle'),
                                disabled: index <= 0
                              },
                              on: {
                                click(evntParame: VxeButtonDefines.ClickEventParams) {
                                  $xeTableCustomPanel.sortMoveUpEvent(evntParame, column)
                                }
                              }
                            })
                            : renderEmptyElement($xeTable),
                          showSortMoveButton
                            ? h(VxeUIButtonComponent, {
                              props: {
                                mode: 'text',
                                icon: 'vxe-icon-arrows-down',
                                title: getI18n('vxe.custom.setting.moveDnTitle'),
                                disabled: index >= items.length - 1
                              },
                              on: {
                                click(evntParame: VxeButtonDefines.ClickEventParams) {
                                  $xeTableCustomPanel.sortMoveDnEvent(evntParame, column)
                                }
                              }
                            })
                            : renderEmptyElement($xeTable),
                          showSortPutButton && !parentItem
                            ? h(VxeUIButtonComponent, {
                              props: {
                                mode: 'text',
                                icon: 'vxe-icon-top',
                                title: getI18n('vxe.custom.setting.putTopTitle'),
                                disabled: index <= 0
                              },
                              on: {
                                click(evntParame: VxeButtonDefines.ClickEventParams) {
                                  $xeTableCustomPanel.sortMoveTopEvent(evntParame, column)
                                }
                              }
                            })
                            : renderEmptyElement($xeTable),
                          showSortPutButton && !parentItem
                            ? h(VxeUIButtonComponent, {
                              props: {
                                mode: 'text',
                                icon: 'vxe-icon-bottom',
                                title: getI18n('vxe.custom.setting.putBottomTitle'),
                                disabled: index >= items.length - 1
                              },
                              on: {
                                click(evntParame: VxeButtonDefines.ClickEventParams) {
                                  $xeTableCustomPanel.sortMoveBottomEvent(evntParame, column)
                                }
                              }
                            })
                            : renderEmptyElement($xeTable)
                        ]
                      : []
                  )
                  : renderEmptyElement($xeTable),
                !parentItem && allowFixed
                  ? h(
                    'div',
                    {
                      class: 'vxe-table-custom--fixed-option'
                    },
                    VxeUIButtonComponent
                      ? [
                          h(VxeUIButtonComponent, {
                            props: {
                              mode: 'text',
                              icon: column.renderFixed === 'left' ? getIcon().TOOLBAR_TOOLS_FIXED_LEFT_ACTIVE : getIcon().TOOLBAR_TOOLS_FIXED_LEFT,
                              status: column.renderFixed === 'left' ? 'primary' : '',
                              disabled: isHidden || (isMaxFixedColumn && !column.renderFixed),
                              title: getI18n(column.renderFixed === 'left' ? 'vxe.toolbar.cancelFixed' : 'vxe.toolbar.fixedLeft')
                            },
                            on: {
                              click: ({ $event }: VxeButtonDefines.ClickEventParams) => {
                                $xeTableCustomPanel.changeFixedOption(column, 'left', $event)
                              }
                            }
                          }),
                          h(VxeUIButtonComponent, {
                            props: {
                              mode: 'text',
                              icon: column.renderFixed === 'right' ? getIcon().TOOLBAR_TOOLS_FIXED_RIGHT_ACTIVE : getIcon().TOOLBAR_TOOLS_FIXED_RIGHT,
                              status: column.renderFixed === 'right' ? 'primary' : '',
                              disabled: isHidden || (isMaxFixedColumn && !column.renderFixed),
                              title: getI18n(column.renderFixed === 'right' ? 'vxe.toolbar.cancelFixed' : 'vxe.toolbar.fixedRight')
                            },
                            on: {
                              click: ({ $event }: VxeButtonDefines.ClickEventParams) => {
                                $xeTableCustomPanel.changeFixedOption(column, 'right', $event)
                              }
                            }
                          })
                        ]
                      : []
                  )
                  : renderEmptyElement($xeTable)
              ]
            )
          )
        }
      })
      return h(
        'div',
        {
          ref: 'refElem',
          key: 'simple',
          class: [
            'vxe-table-custom-wrapper',
            `placement--${placement}`,
            {
              [`size--${vSize}`]: vSize,
              'is--active': customStore.visible
            }
          ],
          style: defPopupStyle
        },
        customStore.visible
          ? [
              h(
                'div',
                {
                  ref: 'refBodyWrapperElem',
                  class: 'vxe-table-custom-simple--body-wrapper'
                },
                [
                  !treeConfig && (aggregateConfig || rowGroupConfig) && $xeTable.getPivotTableAggregateSimplePanel
                    ? h($xeTable.getPivotTableAggregateSimplePanel(), {
                      props: {
                        customStore
                      }
                    })
                    : renderEmptyElement($xeTable),
                  h(
                    'div',
                    {
                      ref: 'refCustomBodyElem',
                      class: 'vxe-table-custom--handle-wrapper'
                    },
                    [
                      h(
                        'div',
                        {
                          class: 'vxe-table-custom--header'
                        },
                        headerSlot
                          ? $xeTable.callSlot(headerSlot, params, h)
                          : [
                              h(
                                'ul',
                                {
                                  class: 'vxe-table-custom--panel-list'
                                },
                                [
                                  h(
                                    'li',
                                    {
                                      class: 'vxe-table-custom--option'
                                    },
                                    [
                                      allowVisible
                                        ? h(
                                          'div',
                                          {
                                            class: [
                                              'vxe-table-custom--checkbox-option',
                                              {
                                                'is--checked': isAllChecked,
                                                'is--indeterminate': isAllIndeterminate
                                              }
                                            ],
                                            attrs: {
                                              title: getI18n('vxe.table.allTitle')
                                            },
                                            on: {
                                              click: $xeTableCustomPanel.allOptionEvent
                                            }
                                          },
                                          [
                                            h('span', {
                                              class: ['vxe-checkbox--icon', isAllIndeterminate ? getIcon().TABLE_CHECKBOX_INDETERMINATE : isAllChecked ? getIcon().TABLE_CHECKBOX_CHECKED : getIcon().TABLE_CHECKBOX_UNCHECKED]
                                            }),
                                            h(
                                              'span',
                                              {
                                                class: 'vxe-checkbox--label'
                                              },
                                              getI18n('vxe.toolbar.customAll')
                                            )
                                          ]
                                        )
                                        : h(
                                          'span',
                                          {
                                            class: 'vxe-checkbox--label'
                                          },
                                          getI18n('vxe.table.customTitle')
                                        )
                                    ]
                                  )
                                ]
                              )
                            ]
                      ),
                      h(
                        'div',
                        {
                          class: 'vxe-table-custom--body'
                        },
                        [
                          topSlot
                            ? h(
                              'div',
                              {
                                class: 'vxe-table-custom--panel-top'
                              },
                              $xeTable.callSlot(topSlot, params, h)
                            )
                            : renderEmptyElement($xeTable),
                          defaultSlot
                            ? h(
                              'div',
                              {
                                class: 'vxe-table-custom--panel-body'
                              },
                              $xeTable.callSlot(defaultSlot, params, h)
                            )
                            : h(
                              'transition-group',
                              {
                                class: 'vxe-table-custom--panel-list',
                                props: {
                                  name: isCustomDragStatus ? 'vxe-table-custom--list' : '',
                                  tag: 'ul'
                                },
                                on: customWrapperOns
                              },
                              colVNs
                            ),
                          bottomSlot
                            ? h(
                              'div',
                              {
                                class: 'vxe-table-custom--panel-bottom'
                              },
                              $xeTable.callSlot(bottomSlot, params, h)
                            )
                            : renderEmptyElement($xeTable)
                        ]
                      ),
                      customOpts.showFooter
                        ? h(
                          'div',
                          {
                            class: 'vxe-table-custom--footer'
                          },
                          footerSlot
                            ? $xeTable.callSlot(footerSlot, params, h)
                            : [
                                h(
                                  'div',
                                  {
                                    class: 'vxe-table-custom--footer-buttons'
                                  },
                                  [
                                    h(VxeUIButtonComponent, {
                                      props: {
                                        mode: 'text',
                                        content: customOpts.resetButtonText || getI18n('vxe.table.customRestore'),
                                        disabled: !isCustomStatus
                                      },
                                      on: {
                                        click: $xeTableCustomPanel.resetCustomEvent
                                      }
                                    }),
                                    immediate
                                      ? h(VxeUIButtonComponent, {
                                        props: {
                                          mode: 'text',
                                          content: customOpts.closeButtonText || getI18n('vxe.table.customClose')
                                        },
                                        on: {
                                          click: $xeTableCustomPanel.cancelCloseEvent
                                        }
                                      })
                                      : h(VxeUIButtonComponent, {
                                        props: {
                                          mode: 'text',
                                          content: customOpts.resetButtonText || getI18n('vxe.table.customCancel')
                                        },
                                        on: {
                                          click: $xeTableCustomPanel.cancelCustomEvent
                                        }
                                      }),
                                    immediate
                                      ? renderEmptyElement($xeTable)
                                      : h(VxeUIButtonComponent, {
                                        props: {
                                          mode: 'text',
                                          status: 'primary',
                                          content: customOpts.confirmButtonText || getI18n('vxe.table.customConfirm')
                                        },
                                        on: {
                                          click: $xeTableCustomPanel.confirmCustomEvent
                                        }
                                      })
                                  ]
                                )
                              ]
                        )
                        : null
                    ]
                  ),
                  $xeTableCustomPanel.renderDragTip(h)
                ]
              )
            ]
          : []
      )
    },
    renderPopupBodys(h: CreateElement) {
      const VxeUIButtonComponent = VxeUI.getComponent('VxeButton')
      const VxeUINumberInputComponent = VxeUI.getComponent('VxeNumberInput')
      const VxeUIRadioGroupComponent = VxeUI.getComponent('VxeRadioGroup')

      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableProps = $xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const { resizable: allResizable } = tableProps
      const { customColumnList } = tableReactData
      const customOpts = $xeTable.computeCustomOpts
      const columnDragOpts = $xeTable.computeColumnDragOpts
      const { immediate, showSortDragButton, showSortMoveButton, showSortPutButton, allowVisible, allowSort, allowFixed, allowAlign, allowHeaderAlign, allowFooterAlign, allowResizable, allowGroup, allowValues, checkMethod, visibleMethod } = customOpts
      const columnOpts = $xeTable.computeColumnOpts
      const resizableOpts = $xeTable.computeResizableOpts
      const { minWidth: reMinWidth, maxWidth: reMaxWidth } = resizableOpts
      const isMaxFixedColumn = $xeTable.computeIsMaxFixedColumn
      const { isCrossDrag, isPeerDrag } = columnDragOpts

      const trVNs: VNode[] = []
      XEUtils.eachTree(customColumnList, (column, index, items, path, parentItem) => {
        const { permissionCode } = column
        const isVisible = (!permissionCode || permission.checkVisible(permissionCode)) && (visibleMethod ? visibleMethod({ $table: $xeTable, column }) : true)
        if (isVisible) {
          // 默认继承调整宽度
          let customMinWidth = 0
          let customMaxWidth = 0
          if (allowResizable) {
            const resizeParams = {
              $table: $xeTable,
              column,
              columnIndex: $xeTable.getColumnIndex(column),
              $columnIndex: $xeTable.getVMColumnIndex(column),
              _columnIndex: $xeTable.getVTColumnIndex(column),
              rowIndex: -1,
              _rowIndex: -1,
              $rowIndex: -1
            }
            if (reMinWidth) {
              customMinWidth = XEUtils.toNumber(XEUtils.isFunction(reMinWidth) ? reMinWidth(resizeParams) : reMinWidth)
            }
            if (reMaxWidth) {
              customMaxWidth = XEUtils.toNumber(XEUtils.isFunction(reMaxWidth) ? reMaxWidth(resizeParams) : reMaxWidth)
            }
          }

          const isChecked = column.renderVisible
          const isIndeterminate = column.halfVisible
          const colTitle = formatText(column.getTitle(), 1)
          const isColGroup = column.children && column.children.length
          const isDisabled = checkMethod ? !checkMethod({ $table: $xeTable, column }) : false
          const isHidden = !isChecked
          const showSortBtn = (isCrossDrag || isPeerDrag ? immediate : false) || column.level === 1

          const alignList = [
            { icon: getIcon().TABLE_CUSTOM_ALIGN_LEFT, value: 'left', title: getI18n('vxe.custom.setting.anLeftTitle'), disabled: isHidden },
            { icon: getIcon().TABLE_CUSTOM_ALIGN_CENTER, value: 'center', title: getI18n('vxe.custom.setting.anCenterTitle'), disabled: isHidden },
            { icon: getIcon().TABLE_CUSTOM_ALIGN_RIGHT, value: 'right', title: getI18n('vxe.custom.setting.anRightTitle'), disabled: isHidden }
          ]

          const tdVNs: VNode[] = []
          if (allowVisible) {
            tdVNs.push(
              h(
                'td',
                {
                  key: 'av',
                  class: 'vxe-table-custom-popup--column-td col--visible'
                },
                [
                  h(
                    'div',
                    {
                      class: [
                        'vxe-table-custom--checkbox-option',
                        {
                          'is--checked': isChecked,
                          'is--indeterminate': isIndeterminate,
                          'is--disabled': isDisabled
                        }
                      ],
                      attrs: {
                        title: getI18n('vxe.custom.setting.colVisible')
                      },
                      on: {
                        click: (evnt: MouseEvent) => {
                          if (!isDisabled) {
                            $xeTableCustomPanel.changeCheckboxOption(column, evnt)
                          }
                        }
                      }
                    },
                    [
                      h('span', {
                        class: ['vxe-checkbox--icon', isIndeterminate ? getIcon().TABLE_CHECKBOX_INDETERMINATE : isChecked ? getIcon().TABLE_CHECKBOX_CHECKED : getIcon().TABLE_CHECKBOX_UNCHECKED]
                      })
                    ]
                  )
                ]
              )
            )
          }
          tdVNs.push(
            h(
              'td',
              {
                key: 'at',
                class: 'vxe-table-custom-popup--column-td col--name'
              },
              [
                h(
                  'div',
                  {
                    class: 'vxe-table-custom-popup--name'
                  },
                  [
                    (allowSort && showSortDragButton) || allowGroup || allowValues
                      ? showSortBtn || ((allowGroup || allowValues) && !isColGroup)
                        ? h(
                          'div',
                          {
                            class: [
                              'vxe-table-custom-popup--column-sort-btn',
                              {
                                'is--disabled': isHidden
                              }
                            ],
                            attrs: {
                              title: getI18n('vxe.custom.setting.sortHelpTip')
                            },
                            on: isHidden
                              ? {}
                              : {
                                  mousedown: $xeTableCustomPanel.sortMousedownEvent,
                                  mouseup: $xeTableCustomPanel.sortMouseupEvent
                                }
                          },
                          [
                            h('i', {
                              class: getIcon().TABLE_CUSTOM_SORT
                            })
                          ]
                        )
                        : h('div', {
                          class: 'vxe-table-custom-popup--column-sort-placeholder'
                        })
                      : renderEmptyElement($xeTable),
                    column.type === 'html'
                      ? h('div', {
                        key: '1',
                        class: 'vxe-table-custom-popup--title',
                        domProps: {
                          innerHTML: colTitle
                        }
                      })
                      : h(
                        'div',
                        {
                          key: '0',
                          class: 'vxe-table-custom-popup--title',
                          attrs: {
                            title: colTitle
                          }
                        },
                        colTitle
                      ),
                    showSortBtn && (showSortMoveButton || showSortPutButton)
                      ? h(
                        'div',
                        {
                          class: 'vxe-table-custom-popup--move-btn'
                        },
                        VxeUIButtonComponent
                          ? [
                              showSortMoveButton
                                ? h(VxeUIButtonComponent, {
                                  props: {
                                    mode: 'text',
                                    icon: 'vxe-icon-arrows-up',
                                    title: getI18n('vxe.custom.setting.moveUpTitle'),
                                    disabled: index <= 0
                                  },
                                  on: {
                                    click(evntParame: VxeButtonDefines.ClickEventParams) {
                                      $xeTableCustomPanel.sortMoveUpEvent(evntParame, column)
                                    }
                                  }
                                })
                                : renderEmptyElement($xeTable),
                              showSortMoveButton
                                ? h(VxeUIButtonComponent, {
                                  props: {
                                    mode: 'text',
                                    icon: 'vxe-icon-arrows-down',
                                    title: getI18n('vxe.custom.setting.moveDnTitle'),
                                    disabled: index >= items.length - 1
                                  },
                                  on: {
                                    click(evntParame: VxeButtonDefines.ClickEventParams) {
                                      $xeTableCustomPanel.sortMoveDnEvent(evntParame, column)
                                    }
                                  }
                                })
                                : renderEmptyElement($xeTable),
                              showSortPutButton && !parentItem
                                ? h(VxeUIButtonComponent, {
                                  props: {
                                    mode: 'text',
                                    icon: 'vxe-icon-top',
                                    title: getI18n('vxe.custom.setting.putTopTitle'),
                                    disabled: index <= 0
                                  },
                                  on: {
                                    click(evntParame: VxeButtonDefines.ClickEventParams) {
                                      $xeTableCustomPanel.sortMoveTopEvent(evntParame, column)
                                    }
                                  }
                                })
                                : renderEmptyElement($xeTable),
                              showSortPutButton && !parentItem
                                ? h(VxeUIButtonComponent, {
                                  props: {
                                    mode: 'text',
                                    icon: 'vxe-icon-bottom',
                                    title: getI18n('vxe.custom.setting.putBottomTitle'),
                                    disabled: index >= items.length - 1
                                  },
                                  on: {
                                    click(evntParame: VxeButtonDefines.ClickEventParams) {
                                      $xeTableCustomPanel.sortMoveBottomEvent(evntParame, column)
                                    }
                                  }
                                })
                                : renderEmptyElement($xeTable)
                            ]
                          : []
                      )
                      : renderEmptyElement($xeTable)
                  ]
                )
              ]
            )
          )
          if (allowResizable) {
            tdVNs.push(
              h(
                'td',
                {
                  key: 'aw',
                  class: 'vxe-table-custom-popup--column-td col--resizable'
                },
                [
                  (column.children && column.children.length) || !(XEUtils.isBoolean(column.resizable) ? column.resizable : columnOpts.resizable || allResizable)
                    ? h('span', '-')
                    : VxeUINumberInputComponent
                      ? h(VxeUINumberInputComponent, {
                        props: {
                          type: 'integer',
                          immediate: false,
                          disabled: isHidden,
                          value: column.renderResizeWidth,
                          min: customMinWidth || 0,
                          max: customMaxWidth || 9999
                        },
                        on: {
                          modelValue(value: any) {
                            const width = Math.max(0, Number(value))
                            column.renderResizeWidth = width
                          },
                          change() {
                            $xeTableCustomPanel.changeColumnWidth(column)
                          }
                        }
                      })
                      : renderEmptyElement($xeTable)
                ]
              )
            )
          }
          if (allowFixed) {
            tdVNs.push(
              h(
                'td',
                {
                  key: 'af',
                  class: 'vxe-table-custom-popup--column-td col--fixed'
                },
                parentItem
                  ? [h('span', '-')]
                  : VxeUIRadioGroupComponent
                    ? [
                        h(VxeUIButtonComponent, {
                          props: {
                            icon: column.renderFixed === 'left' ? getIcon().TOOLBAR_TOOLS_FIXED_LEFT_ACTIVE : getIcon().TOOLBAR_TOOLS_FIXED_LEFT,
                            status: column.renderFixed === 'left' ? 'primary' : '',
                            disabled: isHidden || (isMaxFixedColumn && !column.renderFixed),
                            title: getI18n(column.renderFixed === 'left' ? 'vxe.toolbar.cancelFixed' : 'vxe.toolbar.fixedLeft')
                          },
                          on: {
                            click: ({ $event }: VxeButtonDefines.ClickEventParams) => {
                              $xeTableCustomPanel.changeFixedOption(column, 'left', $event)
                            }
                          }
                        }),
                        h(VxeUIButtonComponent, {
                          props: {
                            icon: column.renderFixed === 'right' ? getIcon().TOOLBAR_TOOLS_FIXED_RIGHT_ACTIVE : getIcon().TOOLBAR_TOOLS_FIXED_RIGHT,
                            status: column.renderFixed === 'right' ? 'primary' : '',
                            disabled: isHidden || (isMaxFixedColumn && !column.renderFixed),
                            title: getI18n(column.renderFixed === 'right' ? 'vxe.toolbar.cancelFixed' : 'vxe.toolbar.fixedRight')
                          },
                          on: {
                            click: ({ $event }: VxeButtonDefines.ClickEventParams) => {
                              $xeTableCustomPanel.changeFixedOption(column, 'right', $event)
                            }
                          }
                        })
                      ]
                    : []
              )
            )
          }
          if (allowAlign) {
            tdVNs.push(
              h(
                'td',
                {
                  key: 'aa',
                  class: 'vxe-table-custom-popup--column-td col--align'
                },
                VxeUIRadioGroupComponent
                  ? [
                      h(VxeUIRadioGroupComponent, {
                        props: {
                          value: column.renderAlign || 'left',
                          type: 'button',
                          strict: false,
                          disabled: isHidden,
                          options: alignList
                        },
                        on: {
                          change({ value, $event }: VxeRadioGroupDefines.ChangeEventParams) {
                            $xeTableCustomPanel.changeAlignOption(column, value, 'align', 'renderAlign', 'custom-align-change', $event)
                          }
                        }
                      })
                    ]
                  : []
              )
            )
          }
          if (allowHeaderAlign) {
            tdVNs.push(
              h(
                'td',
                {
                  key: 'aha',
                  class: 'vxe-table-custom-popup--column-td col--header-align'
                },
                isColGroup
                  ? [h('span', '-')]
                  : VxeUIRadioGroupComponent
                    ? [
                        h(VxeUIRadioGroupComponent, {
                          props: {
                            value: column.renderHeaderAlign || 'left',
                            type: 'button',
                            strict: false,
                            disabled: isHidden,
                            options: alignList
                          },
                          on: {
                            change({ value, $event }: VxeRadioGroupDefines.ChangeEventParams) {
                              $xeTableCustomPanel.changeAlignOption(column, value, 'headerAlign', 'renderHeaderAlign', 'custom-header-align-change', $event)
                            }
                          }
                        })
                      ]
                    : []
              )
            )
          }
          if (allowFooterAlign) {
            tdVNs.push(
              h(
                'td',
                {
                  key: 'afa',
                  class: 'vxe-table-custom-popup--column-td col--footer-align'
                },
                isColGroup
                  ? [h('span', '-')]
                  : VxeUIRadioGroupComponent
                    ? [
                        h(VxeUIRadioGroupComponent, {
                          props: {
                            value: column.renderFooterAlign || 'left',
                            type: 'button',
                            strict: false,
                            disabled: isHidden,
                            options: alignList
                          },
                          on: {
                            change({ value, $event }: VxeRadioGroupDefines.ChangeEventParams) {
                              $xeTableCustomPanel.changeAlignOption(column, value, 'footerAlign', 'renderFooterAlign', 'custom-footer-align-change', $event)
                            }
                          }
                        })
                      ]
                    : []
              )
            )
          }

          trVNs.push(
            h(
              'tr',
              {
                key: column.id,
                attrs: {
                  colid: column.id
                },
                class: [
                  `vxe-table-custom-popup--row level--${column.level}`,
                  {
                    'is--group': isColGroup
                  }
                ],
                on: {
                  dragstart: $xeTableCustomPanel.sortDragstartEvent,
                  dragend: $xeTableCustomPanel.sortDragendEvent,
                  dragover: $xeTableCustomPanel.sortDragoverEvent
                }
              },
              tdVNs
            )
          )
        }
      })
      return trVNs
    },
    renderPopupPanel(h: CreateElement) {
      const VxeUIModalComponent = VxeUI.getComponent('VxeModal')
      const VxeUIDrawerComponent = VxeUI.getComponent('VxeDrawer')
      const VxeUIButtonComponent = VxeUI.getComponent('VxeButton')

      const $xeTableCustomPanel = this
      const props = $xeTableCustomPanel
      const $xeTable = $xeTableCustomPanel.$xeTable
      const tableProps = $xeTable
      const tableReactData = $xeTable as unknown as TableReactData
      const $xeGrid = $xeTable.$xeGrid
      const $xeGantt = $xeTable.$xeGantt

      const { customStore } = props
      const { treeConfig, rowGroupConfig, aggregateConfig } = tableProps
      const { isCustomStatus, customColumnList } = tableReactData
      const vSize = $xeTable.computeSize
      const customOpts = $xeTable.computeCustomOpts
      const aggregateOpts = $xeTable.computeAggregateOpts
      const { panePopupStyle } = customStore
      const { placement: aggPlacement } = aggregateOpts
      const { mode, immediate, modalOptions, drawerOptions, allowVisible, allowFixed, allowAlign, allowHeaderAlign, allowFooterAlign, allowResizable } = customOpts
      const columnOpts = $xeTable.computeColumnOpts
      const { maxFixedSize } = columnOpts
      const modalOpts = Object.assign({}, modalOptions)
      const drawerOpts = Object.assign({}, drawerOptions)
      const slots = customOpts.slots || {}
      const headerSlot = slots.header
      const topSlot = slots.top
      const bottomSlot = slots.bottom
      const defaultSlot = slots.default
      const footerSlot = slots.footer
      const isAllChecked = customStore.isAll
      const isAllIndeterminate = customStore.isIndeterminate
      const isAggRtBmLayout = aggPlacement === 'right' || aggPlacement === 'bottom'
      const params = {
        $table: $xeTable,
        $grid: $xeGrid,
        $gantt: $xeGantt,
        columns: customColumnList,
        isAllChecked,
        isAllIndeterminate,
        isCustomStatus
      }

      const colVNs: VNode[] = []
      const headVNs: VNode[] = []
      if (allowVisible) {
        colVNs.push(
          h('col', {
            key: 'av',
            class: 'vxe-table-custom-popup--column-col col--checkbox'
          })
        )
        headVNs.push(
          h(
            'th',
            {
              key: 'av',
              class: 'vxe-table-custom-popup--column-th col--checkbox'
            },
            [
              h(
                'div',
                {
                  class: [
                    'vxe-table-custom--checkbox-option',
                    {
                      'is--checked': isAllChecked,
                      'is--indeterminate': isAllIndeterminate
                    }
                  ],
                  attrs: {
                    title: getI18n('vxe.table.allTitle')
                  },
                  on: {
                    click: $xeTableCustomPanel.allOptionEvent
                  }
                },
                [
                  h('span', {
                    class: ['vxe-checkbox--icon', isAllIndeterminate ? getIcon().TABLE_CHECKBOX_INDETERMINATE : isAllChecked ? getIcon().TABLE_CHECKBOX_CHECKED : getIcon().TABLE_CHECKBOX_UNCHECKED]
                  })
                  // h('span', {
                  //   class: 'vxe-checkbox--label'
                  // }, getI18n('vxe.toolbar.customAll'))
                ]
              )
            ]
          )
        )
      }
      colVNs.push(
        h('col', {
          key: 'at',
          class: 'vxe-table-custom-popup--column-col col--title'
        })
      )
      headVNs.push(
        h(
          'th',
          {
            key: 'at',
            class: 'vxe-table-custom-popup--column-th col--title'
          },
          getI18n('vxe.custom.setting.colTitle')
        )
      )
      if (allowResizable) {
        colVNs.push(
          h('col', {
            key: 'aw',
            class: 'vxe-table-custom-popup--column-col col--width'
          })
        )
        headVNs.push(
          h(
            'th',
            {
              key: 'aw',
              class: 'vxe-table-custom-popup--column-th col--width'
            },
            getI18n('vxe.custom.setting.colResizable')
          )
        )
      }
      if (allowFixed) {
        colVNs.push(
          h('col', {
            key: 'af',
            class: 'vxe-table-custom-popup--column-col col--fixed'
          })
        )
        headVNs.push(
          h(
            'th',
            {
              key: 'af',
              class: 'vxe-table-custom-popup--column-th col--fixed'
            },
            getI18n(`vxe.custom.setting.${maxFixedSize ? 'colFixedMax' : 'colFixed'}`, [maxFixedSize])
          )
        )
      }
      if (allowAlign) {
        colVNs.push(
          h('col', {
            key: 'aa',
            class: 'vxe-table-custom-popup--column-col col--align'
          })
        )
        headVNs.push(
          h(
            'th',
            {
              key: 'aa',
              class: 'vxe-table-custom-popup--column-th col--align'
            },
            getI18n('vxe.custom.setting.colAlign')
          )
        )
      }
      if (allowHeaderAlign) {
        colVNs.push(
          h('col', {
            key: 'aha',
            class: 'vxe-table-custom-popup--column-col col--header-align'
          })
        )
        headVNs.push(
          h(
            'th',
            {
              key: 'aha',
              class: 'vxe-table-custom-popup--column-th col--header-align'
            },
            getI18n('vxe.custom.setting.colHeadAlign')
          )
        )
      }
      if (allowFooterAlign) {
        colVNs.push(
          h('col', {
            key: 'afa',
            class: 'vxe-table-custom-popup--column-col col--footer-align'
          })
        )
        headVNs.push(
          h(
            'th',
            {
              key: 'afa',
              class: 'vxe-table-custom-popup--column-th col--footer-align'
            },
            getI18n('vxe.custom.setting.colFootAlign')
          )
        )
      }

      const scopedSlots: Record<string, any> = {
        default: () => {
          return h(
            'div',
            {
              ref: 'refBodyWrapperElem',
              class: [
                'vxe-table-custom-popup--body-wrapper',
                `agg-layout--${aggPlacement}`,
                {
                  [`size--${vSize}`]: vSize
                }
              ],
              style: panePopupStyle
            },
            defaultSlot
              ? $xeTable.callSlot(defaultSlot, params, h)
              : [
                  !isAggRtBmLayout && !treeConfig && (aggregateConfig || rowGroupConfig) && $xeTable.getPivotTableAggregatePopupPanel
                    ? h($xeTable.getPivotTableAggregatePopupPanel(), {
                      props: {
                        customStore
                      }
                    })
                    : renderEmptyElement($xeTable),
                  h(
                    'div',
                    {
                      ref: 'refCustomBodyElem',
                      class: 'vxe-table-custom-popup--handle-wrapper'
                    },
                    [
                      topSlot
                        ? h(
                          'div',
                          {
                            class: 'vxe-table-custom-popup--table-top'
                          },
                          $xeTable.callSlot(topSlot, params, h)
                        )
                        : renderEmptyElement($xeTable),
                      h(
                        'div',
                        {
                          class: 'vxe-table-custom-popup--table-wrapper'
                        },
                        [
                          h('table', {}, [
                            h('colgroup', {}, colVNs),
                            h('thead', {}, [h('tr', {}, headVNs)]),
                            h(
                              'transition-group',
                              {
                                class: 'vxe-table-custom--panel-list',
                                props: {
                                  tag: 'tbody',
                                  name: 'vxe-table-custom--list'
                                }
                              },
                              $xeTableCustomPanel.renderPopupBodys(h)
                            )
                          ])
                        ]
                      ),
                      bottomSlot
                        ? h(
                          'div',
                          {
                            class: 'vxe-table-custom-popup--table-bottom'
                          },
                          $xeTable.callSlot(bottomSlot, params, h)
                        )
                        : renderEmptyElement($xeTable),
                      $xeTableCustomPanel.renderDragTip(h)
                    ]
                  ),
                  isAggRtBmLayout && !treeConfig && (aggregateConfig || rowGroupConfig) && $xeTable.getPivotTableAggregatePopupPanel
                    ? h($xeTable.getPivotTableAggregatePopupPanel(), {
                      props: {
                        customStore
                      }
                    })
                    : renderEmptyElement($xeTable)
                ]
          )
        },
        footer: () => {
          if (footerSlot) {
            return $xeTable.callSlot(footerSlot, params, h)
          }
          return h(
            'div',
            {
              class: 'vxe-table-custom-popup--footer'
            },
            [
              h(VxeUIButtonComponent, {
                props: {
                  content: customOpts.resetButtonText || getI18n('vxe.custom.cstmRestore'),
                  disabled: !isCustomStatus
                },
                on: {
                  click: $xeTableCustomPanel.resetCustomEvent
                }
              }),
              immediate
                ? h(VxeUIButtonComponent, {
                  props: {
                    status: 'primary',
                    content: customOpts.resetButtonText || getI18n('vxe.table.customClose')
                  },
                  on: {
                    click: $xeTableCustomPanel.cancelCloseEvent
                  }
                })
                : h(VxeUIButtonComponent, {
                  props: {
                    content: customOpts.resetButtonText || getI18n('vxe.custom.cstmCancel')
                  },
                  on: {
                    click: $xeTableCustomPanel.cancelCustomEvent
                  }
                }),
              immediate
                ? renderEmptyElement($xeTable)
                : h(VxeUIButtonComponent, {
                  props: {
                    status: 'primary',
                    content: customOpts.confirmButtonText || getI18n('vxe.custom.cstmConfirm')
                  },
                  on: {
                    click: $xeTableCustomPanel.confirmCustomEvent
                  }
                })
            ]
          )
        }
      }
      if (headerSlot) {
        scopedSlots.header = () => $xeTable.callSlot(headerSlot, params, h)
      }
      if (mode === 'drawer') {
        return VxeUIDrawerComponent
          ? h(VxeUIDrawerComponent, {
            key: 'drawer',
            props: {
              className: ['vxe-table-custom-drawer-wrapper', 'vxe-table--ignore-clear', drawerOpts.className || ''].join(' '),
              value: customStore.visible,
              title: drawerOpts.title || getI18n('vxe.custom.cstmTitle'),
              width: drawerOpts.width || Math.min(880, Math.floor(document.documentElement.clientWidth * 0.6)),
              position: drawerOpts.position,
              mask: drawerOpts.mask,
              lockView: drawerOpts.lockView,
              resize: !!drawerOpts.resize,
              transfer: drawerOpts.transfer,
              appendTo: drawerOpts.appendTo,
              escClosable: !!drawerOpts.escClosable,
              maskClosable: !!drawerOpts.maskClosable,
              destroyOnClose: drawerOpts.destroyOnClose,
              showFooter: drawerOpts.showFooter
            },
            on: {
              input(value: any) {
                customStore.visible = value
              }
            },
            scopedSlots
          })
          : renderEmptyElement($xeTableCustomPanel)
      }
      return VxeUIModalComponent
        ? h(VxeUIModalComponent, {
          key: 'modal',
          props: {
            className: ['vxe-table-custom-modal-wrapper', 'vxe-table--ignore-clear', modalOpts.className || ''].join(' '),
            value: customStore.visible,
            title: modalOpts.title || getI18n('vxe.custom.cstmTitle'),
            width: modalOpts.width || Math.min(1000, document.documentElement.clientWidth),
            minWidth: modalOpts.minWidth || 800,
            height: modalOpts.height || Math.min(680, document.documentElement.clientHeight),
            minHeight: modalOpts.minHeight || 400,
            showZoom: modalOpts.showZoom,
            showMaximize: modalOpts.showMaximize,
            showMinimize: modalOpts.showMinimize,
            mask: modalOpts.mask,
            lockView: modalOpts.lockView,
            resize: modalOpts.resize,
            transfer: modalOpts.transfer,
            appendTo: modalOpts.appendTo,
            escClosable: !!modalOpts.escClosable,
            maskClosable: !!modalOpts.maskClosable,
            destroyOnClose: modalOpts.destroyOnClose,
            showFooter: modalOpts.showFooter
          },
          on: {
            input(value: any) {
              customStore.visible = value
            }
          },
          scopedSlots
        })
        : renderEmptyElement($xeTableCustomPanel)
    },
    renderVN(h: CreateElement) {
      const $xeTableCustomPanel = this
      const $xeTable = $xeTableCustomPanel.$xeTable

      const customOpts = $xeTable.computeCustomOpts
      if (['modal', 'drawer', 'popup'].includes(`${customOpts.mode}`)) {
        return $xeTableCustomPanel.renderPopupPanel(h)
      }
      return $xeTableCustomPanel.renderSimplePanel(h)
    }
  },
  render(h: CreateElement) {
    return (this as any).renderVN(h)
  }
}) /* define-vxe-component end */
