import { PropType, CreateElement } from 'vue'
import XEUtils from 'xe-utils'
import { VxeUI } from '@vxe-ui/core'
import { defineVxeComponent } from '../../ui/src/comp'
import { getClass, getDefaultConfig } from '../../ui/src/utils'
import { updateCellTitle } from '../../ui/src/dom'
import { getCalcHeight } from './util'

import type { VxeTableDefines, VxeTableConstructor, VxeTablePrivateMethods, TableReactData, TableInternalData, VxeComponentStyleType } from '../../../types'

const sourceType = 'table'
const renderType = 'footer'

const { renderer, renderEmptyElement } = VxeUI

function renderRows(h: CreateElement, _vm: any, isOptimizeMode: boolean, tableColumn: VxeTableDefines.ColumnInfo[], footerTableData: any[], row: any, $rowIndex: number, _rowIndex: number) {
  const props = _vm
  const $xeTable = _vm.$parent as VxeTableConstructor & VxeTablePrivateMethods
  const tableProps = $xeTable
  const tableReactData = $xeTable as unknown as TableReactData
  const tableInternalData = $xeTable as unknown as TableInternalData
  const $xeGrid = $xeTable.$xeGrid
  const $xeGantt = $xeTable.$xeGantt

  const { fixedType } = props
  const { resizable: allResizable, border, footerCellClassName, footerCellStyle, footerAlign: allFooterAlign, footerSpanMethod, align: allAlign, columnKey, showFooterOverflow: allColumnFooterOverflow } = tableProps
  const { scrollXLoad, scrollYLoad, overflowX, mergeFootFlag, currColFlag } = tableReactData
  const { fullColumnIdData, mergeFooterList, mergeFooterCellMaps, scrollXStore, currentCol } = tableInternalData
  const virtualXOpts = $xeTable.computeVirtualXOpts
  const footerTooltipOpts = $xeTable.computeFooterTooltipOpts
  const resizableOpts = $xeTable.resizableOpts
  const { isAllColumnDrag } = resizableOpts
  const columnOpts = $xeTable.computeColumnOpts
  const defaultRowHeight = $xeTable.computeDefaultRowHeight
  const cellOpts = $xeTable.computeCellOpts
  const footerCellOpts = $xeTable.computeFooterCellOpts
  const currCellHeight = getCalcHeight(footerCellOpts.height) || defaultRowHeight
  const rendererOpts = $xeTable.computeRendererOpts

  return tableColumn.map((column, $columnIndex) => {
    const { type, showFooterOverflow, footerAlign, align, footerClassName, editRender, cellRender } = column
    const colid = column.id
    const colRest = fullColumnIdData.get(colid) || ({} as VxeTableDefines.ColumnCacheItem)
    const renderOpts = editRender || cellRender
    const compConf = renderOpts && renderOpts.name ? rendererOpts[renderOpts.name] || renderer.get(renderOpts.name) : null
    const showAllTip = footerTooltipOpts.showAll
    const fixedHiddenColumn = overflowX && (fixedType ? column.fixed !== fixedType : !!column.fixed)

    const cellPadding = getDefaultConfig(footerCellOpts.padding, cellOpts.padding)
    const isAllCellPadding = cellPadding === true
    const isCellPaddingTop = cellPadding ? isAllCellPadding || cellPadding.top !== false : false
    const isCellPaddingBottom = cellPadding ? isAllCellPadding || cellPadding.bottom !== false : false
    const isCellPaddingLeft = cellPadding ? isAllCellPadding || cellPadding.left !== false : false
    const isCellPaddingRight = cellPadding ? isAllCellPadding || cellPadding.right !== false : false

    const footOverflow = getDefaultConfig(showFooterOverflow, allColumnFooterOverflow)
    const footAlign = footerAlign || (compConf ? compConf.tableFooterCellAlign : '') || allFooterAlign || align || (compConf ? compConf.tableCellAlign : '') || allAlign
    const showEllipsis = (footOverflow === true ? footerTooltipOpts.mode : footOverflow) === 'ellipsis'
    const showTitle = (footOverflow === true ? footerTooltipOpts.mode : footOverflow) === 'title'
    const showTooltip = (footOverflow === true ? footerTooltipOpts.mode : footOverflow) === 'tooltip'
    const hasEllipsis = showTitle || showTooltip || showEllipsis
    const showResizable = XEUtils.isBoolean(column.resizable) ? column.resizable : columnOpts.resizable || allResizable
    const attrs: any = { colid }
    const tfOns: any = {}
    const columnIndex = colRest.index
    const _columnIndex = colRest._index
    const itemIndex = _columnIndex
    const cellParams: VxeTableDefines.CellRenderFooterParams & {
      $table: VxeTableConstructor<any> & VxeTablePrivateMethods
    } = {
      source: sourceType,
      $table: $xeTable,
      $grid: $xeGrid,
      $gantt: $xeGantt,
      row,
      rowIndex: _rowIndex,
      _rowIndex,
      $rowIndex,
      column,
      columnIndex,
      $columnIndex,
      _columnIndex,
      itemIndex,
      items: row,
      fixed: fixedType,
      type: renderType,
      data: footerTableData
    }
    if (showTitle || showTooltip || showAllTip) {
      tfOns.mouseenter = (evnt: MouseEvent) => {
        if (showTitle) {
          updateCellTitle(evnt.currentTarget, column)
        } else if (showTooltip || showAllTip) {
          $xeTable.triggerFooterTooltipEvent(evnt, cellParams)
        }
      }
    }
    if (showTooltip || showAllTip) {
      tfOns.mouseleave = (evnt: MouseEvent) => {
        if (showTooltip || showAllTip) {
          $xeTable.handleTargetLeaveEvent(evnt)
        }
      }
    }
    tfOns.click = (evnt: MouseEvent) => {
      $xeTable.triggerFooterCellClickEvent(evnt, cellParams)
    }
    tfOns.dblclick = (evnt: MouseEvent) => {
      $xeTable.triggerFooterCellDblclickEvent(evnt, cellParams)
    }
    let isMergeCell = false
    // 合并行或列
    if (mergeFootFlag && mergeFooterList.length) {
      const spanRest = mergeFooterCellMaps.get(`${_rowIndex}:${_columnIndex}`)
      if (spanRest) {
        const { rowspan, colspan } = spanRest
        if (!rowspan || !colspan) {
          return null
        }
        if (rowspan > 1) {
          isMergeCell = true
          attrs.rowspan = rowspan
        }
        if (colspan > 1) {
          isMergeCell = true
          attrs.colspan = colspan
        }
      }
    } else if (footerSpanMethod) {
      // 自定义合并方法
      const { rowspan = 1, colspan = 1 } = footerSpanMethod(cellParams) || {}
      if (!rowspan || !colspan) {
        return null
      }
      if (rowspan > 1) {
        attrs.rowspan = rowspan
      }
      if (colspan > 1) {
        attrs.colspan = colspan
      }
    }
    const isLastColumn = $columnIndex === tableColumn.length - 1
    const isAutoCellWidth = !column.resizeWidth && (column.minWidth === 'auto' || column.width === 'auto')

    let isVNPreEmptyStatus = false
    if (isOptimizeMode && overflowX && !isMergeCell) {
      if (scrollXLoad && tableColumn.length > 10 && !column.fixed && !virtualXOpts.immediate && (_columnIndex < scrollXStore.visibleStartIndex - scrollXStore.preloadSize || _columnIndex > scrollXStore.visibleEndIndex + scrollXStore.preloadSize)) {
        isVNPreEmptyStatus = true
      }
    }

    const tcStyle: Record<string, string> = {}
    if (hasEllipsis) {
      tcStyle.height = `${currCellHeight}px`
    } else {
      tcStyle.minHeight = `${currCellHeight}px`
    }

    return h(
      'td',
      {
        class: [
          'vxe-table--column vxe-footer--column',
          column.id,
          {
            [`col--${footAlign}`]: footAlign,
            [`col--${type}`]: type,
            'col--last': isLastColumn,
            'fixed--width': !isAutoCellWidth,
            'fixed--hidden': fixedHiddenColumn,
            'is--pg-top': isCellPaddingTop,
            'is--pg-bottom': isCellPaddingBottom,
            'is--pg-left': isCellPaddingLeft,
            'is--pg-right': isCellPaddingRight,
            'col--ellipsis': hasEllipsis,
            'col--current': currColFlag && currentCol === column
          },
          getClass(footerClassName, cellParams),
          getClass(footerCellClassName, cellParams)
        ],
        attrs,
        style: footerCellStyle ? ((XEUtils.isFunction(footerCellStyle) ? footerCellStyle(cellParams) : footerCellStyle) as VxeComponentStyleType) : undefined,
        on: tfOns,
        key: columnKey || scrollXLoad || scrollYLoad || columnOpts.useKey || columnOpts.drag ? column.id : $columnIndex
      },
      [
        h(
          'div',
          {
            class: [
              'vxe-cell',
              {
                'c--title': showTitle,
                'c--tooltip': showTooltip,
                'c--ellipsis': showEllipsis
              }
            ],
            style: tcStyle
          },
          isVNPreEmptyStatus
            ? []
            : [
                h(
                  'div',
                  {
                    attrs: {
                      colid
                    },
                    class: 'vxe-cell--wrapper vxe-footer-cell--wrapper'
                  },
                  column.renderFooter(h, cellParams)
                )
              ]
        ),
        /**
         * 列宽拖动
         */
        !fixedHiddenColumn && showResizable && isAllColumnDrag
          ? h('div', {
            class: [
              'vxe-cell--col-resizable',
              {
                'is--line': !border || border === 'none'
              }
            ],
            on: {
              mousedown: (evnt: MouseEvent) => $xeTable.handleColResizeMousedownEvent(evnt, fixedType, cellParams),
              dblclick: (evnt: MouseEvent) => $xeTable.handleColResizeDblclickEvent(evnt, cellParams)
            }
          })
          : renderEmptyElement($xeTable)
      ]
    )
  })
}

function renderHeads(h: CreateElement, _vm: any, isOptimizeMode: boolean, renderColumnList: VxeTableDefines.ColumnInfo[]) {
  const props = _vm
  const $xeTable = _vm.$parent as VxeTableConstructor & VxeTablePrivateMethods
  const tableProps = $xeTable

  const { fixedType, footerTableData } = props

  const { footerRowClassName, footerRowStyle } = tableProps

  return (footerTableData as any[][]).map((row, _rowIndex) => {
    const $rowIndex = _rowIndex
    const rowParams = { $table: $xeTable, row, rowIndex: _rowIndex, _rowIndex, $rowIndex, fixed: fixedType, type: renderType }

    return h(
      'tr',
      {
        key: _rowIndex,
        class: ['vxe-footer--row', footerRowClassName ? (XEUtils.isFunction(footerRowClassName) ? footerRowClassName(rowParams) : footerRowClassName) : ''],
        style: footerRowStyle ? ((XEUtils.isFunction(footerRowStyle) ? footerRowStyle(rowParams) : footerRowStyle) as VxeComponentStyleType) : undefined
      },
      renderRows(h, _vm, isOptimizeMode, renderColumnList, footerTableData, row, _rowIndex, _rowIndex)
    )
  })
}

export default /* define-vxe-component start */ defineVxeComponent({
  name: 'VxeTableFooter',
  props: {
    footerTableData: {
      type: Array as PropType<any[][]>,
      default: () => []
    },
    tableColumn: {
      type: Array as PropType<VxeTableDefines.ColumnInfo[]>,
      default: () => []
    },
    fixedColumn: {
      type: Array as PropType<VxeTableDefines.ColumnInfo[]>,
      default: () => []
    },
    fixedType: {
      type: String as PropType<'right' | 'left' | ''>,
      default: null
    }
  },
  mounted() {
    const _vm = this
    const props = _vm
    const $xeTable = _vm.$parent as VxeTableConstructor & VxeTablePrivateMethods
    const tableInternalData = $xeTable as unknown as TableInternalData

    const { fixedType } = props
    const { elemStore } = tableInternalData
    const prefix = `${fixedType || 'main'}-footer-`
    elemStore[`${prefix}wrapper`] = _vm.$refs.refElem
    elemStore[`${prefix}scroll`] = _vm.$refs.refFooterScroll
    elemStore[`${prefix}table`] = _vm.$refs.refFooterTable
    elemStore[`${prefix}colgroup`] = _vm.$refs.refFooterColgroup
    elemStore[`${prefix}list`] = _vm.$refs.refFooterTFoot
    elemStore[`${prefix}xSpace`] = _vm.$refs.refFooterXSpace
  },
  destroyed() {
    const _vm = this
    const props = _vm
    const $xeTable = _vm.$parent as VxeTableConstructor & VxeTablePrivateMethods
    const tableInternalData = $xeTable as unknown as TableInternalData

    const { fixedType } = props
    const { elemStore } = tableInternalData
    const prefix = `${fixedType || 'main'}-footer-`
    elemStore[`${prefix}wrapper`] = null
    elemStore[`${prefix}scroll`] = null
    elemStore[`${prefix}table`] = null
    elemStore[`${prefix}colgroup`] = null
    elemStore[`${prefix}list`] = null
    elemStore[`${prefix}xSpace`] = null
  },
  render(h: CreateElement) {
    const _vm = this as any
    const props = _vm
    const $xeTable = _vm.$parent as VxeTableConstructor & VxeTablePrivateMethods
    const tableReactData = $xeTable as unknown as TableReactData
    const tableInternalData = $xeTable as unknown as TableInternalData

    const { xID } = $xeTable

    const { fixedType, fixedColumn, tableColumn } = props
    const { visibleColumn, fullColumnIdData, dragColObj } = tableInternalData
    const { isGroup, isColLoading, overflowX, scrollXLoad, dragColId } = tableReactData
    const isFooterRenderOptimize = $xeTable.computeIsFooterRenderOptimize

    let renderColumnList = tableColumn as VxeTableDefines.ColumnInfo[]
    const isOptimizeMode = isFooterRenderOptimize

    if (!isOptimizeMode || (!isColLoading && (fixedType || !overflowX))) {
      renderColumnList = visibleColumn
    }

    if (fixedType) {
      if (isOptimizeMode) {
        renderColumnList = fixedColumn || []
      }
    }

    if (!fixedType && !isGroup) {
      // 列拖拽
      if (scrollXLoad && (dragColId && dragColObj)) {
        if (renderColumnList.length > 2) {
          const dCowRest = fullColumnIdData.get(dragColId)
          if (dCowRest) {
            const dcIndex = dCowRest._index
            const firstCol = renderColumnList[0]
            const lastCol = renderColumnList[renderColumnList.length - 1]
            const firstColRest = fullColumnIdData.get(firstCol.id)
            const lastColRest = fullColumnIdData.get(lastCol.id)
            if (firstColRest && lastColRest) {
              const fcIndex = firstColRest._index
              const lcIndex = lastColRest._index
              if (dcIndex < fcIndex) {
                renderColumnList = [dragColObj].concat(renderColumnList)
              } else if (dcIndex > lcIndex) {
                renderColumnList = renderColumnList.concat([dragColObj])
              }
            }
          }
        }
      }
    }

    return h(
      'div',
      {
        ref: 'refElem',
        class: ['vxe-table--footer-wrapper', fixedType ? `fixed-${fixedType}--wrapper` : 'body--wrapper'],
        attrs: {
          xid: xID
        }
      },
      [
        h(
          'div',
          {
            ref: 'refFooterScroll',
            class: 'vxe-table--footer-inner-wrapper',
            on: {
              scroll(evnt: Event) {
                $xeTable.triggerFooterScrollEvent(evnt, fixedType)
              }
            }
          },
          [
            fixedType
              ? renderEmptyElement($xeTable)
              : h('div', {
                ref: 'refFooterXSpace',
                class: 'vxe-body--x-space'
              }),
            h(
              'table',
              {
                ref: 'refFooterTable',
                class: 'vxe-table--footer',
                attrs: {
                  xid: xID,
                  cellspacing: 0,
                  cellpadding: 0,
                  border: 0,
                  xvm: isOptimizeMode ? '1' : null
                }
              },
              [
                /**
                 * 列宽
                 */
                h(
                  'colgroup',
                  {
                    ref: 'refFooterColgroup'
                  },
                  renderColumnList.map((column, $columnIndex) => {
                    return h('col', {
                      attrs: {
                        name: column.id
                      },
                      key: $columnIndex,
                      style: {
                        width: `${column.renderWidth}px`
                      }
                    })
                  })
                ),
                /**
                 * 底部
                 */
                h(
                  'tfoot',
                  {
                    ref: 'refFooterTFoot'
                  },
                  renderHeads(h, _vm, isOptimizeMode, renderColumnList)
                )
              ]
            )
          ]
        )
      ]
    )
  }
}) /* define-vxe-component end */
