import { PropType, CreateElement, VNode } from 'vue'
import XEUtils from 'xe-utils'
import { VxeUI } from '@vxe-ui/core'
import { defineVxeComponent } from '../../ui/src/comp'
import { isEnableConf, getClass, getDefaultConfig, hasEnableConf } from '../../ui/src/utils'
import { getCalcHeight, convertHeaderColumnToRows, convertHeaderToGridRows } from './util'
import { getSlotVNs } from '../../ui/src/vn'

import type { VxeTableDefines, VxeTableConstructor, VxeTablePrivateMethods, VxeColumnPropTypes, TableReactData, TableInternalData, VxeComponentStyleType, VxeGlobalRendererHandles } from '../../../types'

const { renderer, renderEmptyElement } = VxeUI

const sourceType = 'table'
const renderType = 'header'

function renderRows(h: CreateElement, _vm: any, isGroup: boolean, isOptimizeMode: boolean, headerGroups: VxeTableDefines.ColumnInfo[][], _rowIndex: number, cols: VxeTableDefines.ColumnInfo[]) {
  const props = _vm
  const $xeTable = _vm.$parent as VxeTableConstructor & VxeTablePrivateMethods
  const $xeGrid = $xeTable.$xeGrid
  const $xeGantt = $xeTable.$xeGantt
  const tableProps = $xeTable
  const tableReactData = $xeTable as unknown as TableReactData
  const tableInternalData = $xeTable as unknown as TableInternalData

  const { fixedType } = props
  const { resizable: allResizable, columnKey, showCustomHeader, headerCellClassName, headerCellStyle, showHeaderOverflow: allColumnHeaderOverflow, headerAlign: allHeaderAlign, align: allAlign, mouseConfig } = tableProps
  const { dragColId, scrollXLoad, scrollYLoad, overflowX, mergeHeadFlag, tableColumn, currColFlag, isAllSelected: isAllCheckboxSelected, isIndeterminate: isAllCheckboxIndeterminate } = tableReactData
  const { fullColumnIdData, scrollXStore, mergeHeaderList, mergeHeaderCellMaps, currentCol, dragColObj } = tableInternalData
  const virtualXOpts = $xeTable.computeVirtualXOpts
  const columnOpts = $xeTable.computeColumnOpts
  const columnDragOpts = $xeTable.computeColumnDragOpts
  const headerTooltipOpts = $xeTable.computeHeaderTooltipOpts
  const cellOpts = $xeTable.computeCellOpts
  const defaultRowHeight = $xeTable.computeDefaultRowHeight
  const headerCellOpts = $xeTable.computeHeaderCellOpts
  const rendererOpts = $xeTable.computeRendererOpts
  const mouseOpts = $xeTable.computeMouseOpts
  const currCellHeight = getCalcHeight(headerCellOpts.height) || defaultRowHeight
  const isAllCheckboxDisabled = $xeTable.computeIsAllCheckboxDisabled
  const { disabledMethod: dragDisabledMethod, isCrossDrag, isPeerDrag } = columnDragOpts
  const isLastRow = _rowIndex === headerGroups.length - 1

  return cols.map((column, $columnIndex) => {
    const { type, showHeaderOverflow, headerAlign, align, filters, headerClassName, editRender, cellRender } = column
    // const { enabled } = tooltipOpts
    const colid = column.id
    const colRest = fullColumnIdData.get(colid) || ({} as VxeTableDefines.ColumnCacheItem)
    const renderOpts = editRender || cellRender
    const compConf = renderOpts && renderOpts.name ? rendererOpts[renderOpts.name] || renderer.get(renderOpts.name) : null
    const isColGroup = column.children && column.children.length
    const fixedHiddenColumn = overflowX && !isColGroup && (fixedType ? column.fixed !== fixedType : !!column.fixed)

    const cellPadding = getDefaultConfig(headerCellOpts.padding, cellOpts.padding)
    const isAllCellPadding = cellPadding === true
    const isCellPaddingTop = cellPadding ? isAllCellPadding || cellPadding.top !== false : false
    const isCellPaddingBottom = cellPadding ? isAllCellPadding || cellPadding.bottom !== false : false
    const isCellPaddingLeft = cellPadding ? isAllCellPadding || cellPadding.left !== false : false
    const isCellPaddingRight = cellPadding ? isAllCellPadding || cellPadding.right !== false : false

    const headOverflow = getDefaultConfig(showHeaderOverflow, allColumnHeaderOverflow)
    const headAlign = headerAlign || (compConf ? compConf.tableHeaderCellAlign : '') || allHeaderAlign || align || (compConf ? compConf.tableCellAlign : '') || allAlign
    const showEllipsis = (headOverflow === true ? headerTooltipOpts.mode : headOverflow) === 'ellipsis'
    const showTitle = (headOverflow === true ? headerTooltipOpts.mode : headOverflow) === 'title'
    const showTooltip = (headOverflow === true ? headerTooltipOpts.mode : headOverflow) === 'tooltip'
    const hasEllipsis = showTitle || showTooltip || showEllipsis

    let hasFilter = false
    let firstFilterOption: VxeColumnPropTypes.FilterItem | null = null
    if (filters) {
      firstFilterOption = filters[0]
      hasFilter = filters.some((item: VxeColumnPropTypes.FilterItem) => item.checked)
    }
    const columnIndex = colRest.index
    const _columnIndex = showCustomHeader ? $columnIndex : colRest._index
    const cellParams: VxeTableDefines.CellRenderHeaderParams & {
      $table: VxeTableConstructor & VxeTablePrivateMethods
    } = {
      $table: $xeTable,
      $grid: $xeGrid,
      $gantt: $xeGantt,
      rowIndex: _rowIndex,
      _rowIndex,
      $rowIndex: _rowIndex,
      column,
      columnIndex,
      $columnIndex,
      _columnIndex,
      firstFilterOption: firstFilterOption as VxeTableDefines.FilterOption,
      fixed: fixedType,

      // 复选框勾选状态
      checked: isAllCheckboxSelected,
      disabled: isAllCheckboxDisabled,
      indeterminate: isAllCheckboxIndeterminate,

      source: sourceType,
      type: renderType,
      isHidden: fixedHiddenColumn,
      hasFilter
    }
    const thAttrs: Record<string, string | number | null> = {
      colid
    }
    let isMergeCell = false
    // 合并行或列
    if (!showCustomHeader) {
      thAttrs.colspan = column.colSpan > 1 ? column.colSpan : null
      thAttrs.rowspan = column.rowSpan > 1 ? column.rowSpan : null
    }
    if (mergeHeadFlag && mergeHeaderList.length && (showCustomHeader || isLastRow)) {
      const spanRest = mergeHeaderCellMaps.get(`${_rowIndex}:${showCustomHeader ? $columnIndex : _columnIndex}`)
      if (spanRest) {
        const { rowspan, colspan } = spanRest
        if (!rowspan || !colspan) {
          return null
        }
        if (rowspan > 1) {
          isMergeCell = true
          thAttrs.rowspan = rowspan
        }
        if (colspan > 1) {
          isMergeCell = true
          thAttrs.colspan = colspan
        }
      }
    }
    const thOns: any = {
      click: (evnt: MouseEvent) => $xeTable.triggerHeaderCellClickEvent(evnt, cellParams),
      dblclick: (evnt: MouseEvent) => $xeTable.triggerHeaderCellDblclickEvent(evnt, cellParams)
    }
    const isColDragCell = columnOpts.drag && columnDragOpts.trigger === 'cell'
    let isDisabledDrag = false
    if (isColDragCell) {
      isDisabledDrag = !!(dragDisabledMethod && dragDisabledMethod(cellParams))
    }
    // 按下事件处理
    if (hasEnableConf(mouseConfig, mouseOpts) || isColDragCell) {
      thOns.mousedown = (evnt: any) => $xeTable.triggerHeaderCellMousedownEvent(evnt, cellParams)
    }
    // 拖拽列事件
    if (columnOpts.drag) {
      thOns.dragstart = $xeTable.handleHeaderCellDragDragstartEvent
      thOns.dragend = $xeTable.handleHeaderCellDragDragendEvent
      thOns.dragover = $xeTable.handleHeaderCellDragDragoverEvent
      if (isColDragCell) {
        thOns.mouseup = $xeTable.handleHeaderCellDragMouseupEvent
      }
    }
    const isLastColumn = $columnIndex === cols.length - 1
    const showResizable = XEUtils.isBoolean(column.resizable) ? column.resizable : columnOpts.resizable || allResizable
    const isAutoCellWidth = !column.resizeWidth && (column.minWidth === 'auto' || column.width === 'auto')

    let isVNPreEmptyStatus = false
    if (isOptimizeMode && overflowX && !isGroup && !isMergeCell) {
      if (dragColId && dragColObj ? dragColId !== colid : true) {
        if (scrollXLoad && tableColumn.length > 10 && !column.fixed && !virtualXOpts.immediate && (_columnIndex < scrollXStore.visibleStartIndex - scrollXStore.preloadSize || _columnIndex > scrollXStore.visibleEndIndex + scrollXStore.preloadSize)) {
          isVNPreEmptyStatus = true
        }
      }
    }

    const tcStyle: Record<string, string> = {}
    if (hasEllipsis) {
      tcStyle.height = `${currCellHeight}px`
    } else {
      tcStyle.minHeight = `${currCellHeight}px`
    }

    if (showCustomHeader) {
      // custom
    } else if (isColGroup && !isLastRow) {
      let childWidth = 0
      XEUtils.eachTree(column.children, (childRow) => {
        if (childRow.visible && (!childRow.children || !childRow.children.length)) {
          childWidth += childRow.renderWidth
        }
      })
      tcStyle.width = `${childWidth}px`
    }

    return h(
      'th',
      {
        class: [
          'vxe-table--column vxe-header--column',
          colid,
          fixedHiddenColumn ? 'fixed--hidden' : 'fixed--visible',
          {
            [`col--${headAlign}`]: headAlign,
            [`col--${type}`]: type,
            'col--last': isLastColumn,
            'col--fixed': column.fixed,
            'col--group': isColGroup,
            'col--ellipsis': hasEllipsis,
            'fixed--width': !isAutoCellWidth,
            'is--pg-top': isCellPaddingTop,
            'is--pg-bottom': isCellPaddingBottom,
            'is--pg-left': isCellPaddingLeft,
            'is--pg-right': isCellPaddingRight,
            'is--sortable': column.sortable,
            'col--filter': !!filters,
            'is--filter-active': hasFilter,
            'is--drag-active': columnOpts.drag && !column.fixed && !isDisabledDrag && (isCrossDrag || isPeerDrag || !column.parentId),
            'is--drag-disabled': columnOpts.drag && isDisabledDrag,
            'col--current': currColFlag && currentCol === column
          },
          getClass(headerClassName, cellParams),
          getClass(headerCellClassName, cellParams)
        ],
        attrs: thAttrs,
        style: headerCellStyle ? ((XEUtils.isFunction(headerCellStyle) ? headerCellStyle(cellParams) : headerCellStyle) as VxeComponentStyleType) : undefined,
        on: thOns,
        key: showCustomHeader ? `${colid}${$columnIndex}` : columnKey || scrollXLoad || scrollYLoad || columnOpts.useKey || columnOpts.drag || isColGroup ? colid : $columnIndex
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
          isVNPreEmptyStatus || (isOptimizeMode && fixedHiddenColumn)
            ? []
            : [
                h(
                  'div',
                  {
                    attrs: {
                      colid
                    },
                    class: 'vxe-cell--wrapper vxe-header-cell--wrapper'
                  },
                  column.renderHeader(h, cellParams)
                )
              ]
        ),
        /**
         * 列宽拖动
         */
        !fixedHiddenColumn && showResizable && (!showCustomHeader || isLastRow)
          ? h('div', {
            class: 'vxe-cell--col-resizable',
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

function renderFilterRows(h: CreateElement, _vm: any, isOptimizeMode: boolean, cols: VxeTableDefines.ColumnInfo[]) {
  const props = _vm
  const $xeTable = _vm.$parent as VxeTableConstructor & VxeTablePrivateMethods
  const $xeGrid = $xeTable.$xeGrid
  const $xeGantt = $xeTable.$xeGantt
  const tableProps = $xeTable
  const tableReactData = $xeTable as unknown as TableReactData
  const tableInternalData = $xeTable as unknown as TableInternalData

  const { fixedType } = props
  const { showHeaderOverflow: allColumnHeaderOverflow, headerAlign: allHeaderAlign, align: allAlign } = tableProps
  const { overflowX, currColFlag } = tableReactData
  const { fullColumnIdData, currentCol } = tableInternalData
  const headerTooltipOpts = $xeTable.computeHeaderTooltipOpts
  const cellOpts = $xeTable.computeCellOpts
  const defaultRowHeight = $xeTable.computeDefaultRowHeight
  const headerCellOpts = $xeTable.computeHeaderCellOpts
  const floatingFilterOpts = $xeTable.computeFloatingFilterOpts
  const rendererOpts = $xeTable.computeRendererOpts
  const { cellClassName } = floatingFilterOpts
  const currCellHeight = getCalcHeight(headerCellOpts.height) || defaultRowHeight

  return cols.map((column, $columnIndex) => {
    const { type, showHeaderOverflow, headerAlign, align, filters, editRender, cellRender, floatingFilters, filterRender, slots } = column
    const colid = column.id
    const colRest = fullColumnIdData.get(colid) || ({} as VxeTableDefines.ColumnCacheItem)
    const renderOpts = editRender || cellRender
    const compConf = renderOpts && renderOpts.name ? rendererOpts[renderOpts.name] || renderer.get(renderOpts.name) : null
    const flCompConf = isEnableConf(filterRender) && filterRender.name ? rendererOpts[filterRender.name] || renderer.get(filterRender.name) : null
    const rtFloatingFilter = flCompConf ? flCompConf.renderTableFloatingFilter : null
    const flSlot = slots ? slots.floatingFilter || slots['floating-filter'] : null
    const fixedHiddenColumn = overflowX && (fixedType ? column.fixed !== fixedType : !!column.fixed)

    const cellPadding = getDefaultConfig(headerCellOpts.padding, cellOpts.padding)
    const isAllCellPadding = cellPadding === true
    const isCellPaddingTop = cellPadding ? isAllCellPadding || cellPadding.top !== false : false
    const isCellPaddingBottom = cellPadding ? isAllCellPadding || cellPadding.bottom !== false : false
    const isCellPaddingLeft = cellPadding ? isAllCellPadding || cellPadding.left !== false : false
    const isCellPaddingRight = cellPadding ? isAllCellPadding || cellPadding.right !== false : false

    const headOverflow = XEUtils.eqNull(showHeaderOverflow) ? allColumnHeaderOverflow : showHeaderOverflow
    const headAlign = headerAlign || (compConf ? compConf.tableHeaderCellAlign : '') || allHeaderAlign || align || (compConf ? compConf.tableCellAlign : '') || allAlign
    const showEllipsis = (headOverflow === true ? headerTooltipOpts.mode : headOverflow) === 'ellipsis'
    const showTitle = (headOverflow === true ? headerTooltipOpts.mode : headOverflow) === 'title'
    const showTooltip = (headOverflow === true ? headerTooltipOpts.mode : headOverflow) === 'tooltip'
    const hasEllipsis = showTitle || showTooltip || showEllipsis
    let hasFilter = false
    let firstFilterOption: VxeTableDefines.FilterOption | null = null
    if (filters) {
      firstFilterOption = filters[0] as VxeTableDefines.FilterOption
      hasFilter = filters.some((item) => item.checked)
    }
    const columnIndex = colRest.index
    const _columnIndex = colRest._index
    const cellParams: VxeTableDefines.CellFloatingFilterParams & {
      $table: VxeTableConstructor & VxeTablePrivateMethods
    } = {
      $table: $xeTable,
      $grid: $xeGrid,
      $gantt: $xeGantt,
      column: column,
      columnIndex,
      $columnIndex,
      _columnIndex,
      option: firstFilterOption as VxeTableDefines.FilterOption,
      fixed: fixedType,
      source: sourceType,
      type: renderType,
      isHidden: fixedHiddenColumn,
      hasFilter
    }
    const thAttrs: Record<string, string | number | null> = {
      colid
    }

    const isLastColumn = $columnIndex === cols.length - 1
    const isAutoCellWidth = !column.resizeWidth && (column.minWidth === 'auto' || column.width === 'auto')

    const tcStyle: Record<string, string> = {}
    if (hasEllipsis) {
      tcStyle.height = `${currCellHeight}px`
    } else {
      tcStyle.minHeight = `${currCellHeight}px`
    }

    return h(
      'th',
      {
        class: [
          'vxe-table--column vxe-header--column is--floating-filters',
          colid,
          fixedHiddenColumn ? 'fixed--hidden' : 'fixed--visible',
          {
            [`col--${headAlign}`]: headAlign,
            [`col--${type}`]: type,
            'col--last': isLastColumn,
            'col--fixed': column.fixed,
            'col--ellipsis': hasEllipsis,
            'fixed--width': !isAutoCellWidth,
            'is--pg-top': isCellPaddingTop,
            'is--pg-bottom': isCellPaddingBottom,
            'is--pg-left': isCellPaddingLeft,
            'is--pg-right': isCellPaddingRight,
            'is--sortable': column.sortable,
            'col--filter': !!filters,
            'is--filter-active': hasFilter,
            'col--current': currColFlag && currentCol === column
          }
        ],
        key: colid,
        attrs: thAttrs
      },
      [
        h(
          'div',
          {
            class: [
              'vxe-cell',
              '' + (cellClassName || ''),
              {
                'c--title': showTitle,
                'c--tooltip': showTooltip,
                'c--ellipsis': showEllipsis
              }
            ],
            style: tcStyle
          },
          isOptimizeMode && fixedHiddenColumn && !floatingFilters
            ? []
            : [
                h(
                  'div',
                  {
                    attrs: {
                      colid
                    },
                    class: 'vxe-cell--wrapper vxe-header-cell--wrapper'
                  },
                  flSlot ? $xeTable.callSlot(flSlot, cellParams, h) : rtFloatingFilter && firstFilterOption ? getSlotVNs(rtFloatingFilter.call($xeTable, h, filterRender, cellParams as unknown as VxeGlobalRendererHandles.RenderTableFloatingFilterParams)) : []
                )
              ]
        )
      ]
    )
  })
}

function renderHeads(h: CreateElement, _vm: any, isGroup: boolean, isOptimizeMode: boolean, headerGroups: VxeTableDefines.ColumnInfo[][], renderColumnList: VxeTableDefines.ColumnInfo[]) {
  const props = _vm
  const $xeTable = _vm.$parent as VxeTableConstructor & VxeTablePrivateMethods
  const tableProps = $xeTable

  const { fixedType } = props

  const { headerRowClassName, headerRowStyle } = tableProps
  const floatingFilterOpts = $xeTable.computeFloatingFilterOpts
  const isFFEnabled = floatingFilterOpts.enabled
  const isFFTop = floatingFilterOpts.position === 'top'
  const rowVNs: VNode[] = []

  if (isFFEnabled && isFFTop) {
    rowVNs.push(
      h('tr', {
        key: 'fft',
        class: ['vxe-header--row is--floating-filters', '' + (floatingFilterOpts.rowClassName || '')]
      }, renderFilterRows(h, _vm, isOptimizeMode, renderColumnList))
    )
  }

  headerGroups.forEach((cols, _rowIndex) => {
    const params = { $table: $xeTable, rowIndex: _rowIndex, _rowIndex, $rowIndex: _rowIndex, fixed: fixedType, type: renderType }
    rowVNs.push(
      h('tr', {
        key: _rowIndex,
        class: ['vxe-header--row', headerRowClassName ? (XEUtils.isFunction(headerRowClassName) ? headerRowClassName(params) : headerRowClassName) : ''],
        style: headerRowStyle ? ((XEUtils.isFunction(headerRowStyle) ? headerRowStyle(params) : headerRowStyle) as VxeComponentStyleType) : undefined
      }, renderRows(h, _vm, isGroup, isOptimizeMode, headerGroups, _rowIndex, cols))
    )
  })

  if (isFFEnabled && !isFFTop) {
    rowVNs.push(
      h('tr', {
        key: 'ffb',
        class: ['vxe-header--row is--floating-filters', '' + (floatingFilterOpts.rowClassName || '')]
      }, renderFilterRows(h, _vm, isOptimizeMode, renderColumnList))
    )
  }

  return rowVNs
}

export default /* define-vxe-component start */ defineVxeComponent({
  name: 'VxeTableHeader',
  props: {
    tableData: Array as PropType<any[]>,
    tableColumn: Array as PropType<VxeTableDefines.ColumnInfo[]>,
    tableGroupColumn: Array as PropType<VxeTableDefines.ColumnInfo[]>,
    fixedColumn: Array as PropType<VxeTableDefines.ColumnInfo[]>,
    fixedType: {
      type: String as PropType<'right' | 'left' | ''>,
      default: null
    }
  },
  data() {
    const headerColumn: VxeTableDefines.ColumnInfo[][] = []

    return {
      headerColumn
    }
  },
  watch: {
    tableColumn() {
      const _vm = this as any

      _vm.uploadColumn()
    }
  },
  created() {
    const _vm = this as any
    _vm.uploadColumn()
  },
  mounted() {
    const _vm = this
    const props = _vm
    const $xeTable = _vm.$parent as VxeTableConstructor & VxeTablePrivateMethods
    const internalData = $xeTable as unknown as TableInternalData

    const { fixedType } = props
    const { elemStore } = internalData
    const prefix = `${fixedType || 'main'}-header-`
    elemStore[`${prefix}wrapper`] = _vm.$refs.refElem
    elemStore[`${prefix}scroll`] = _vm.$refs.refHeaderScroll
    elemStore[`${prefix}table`] = _vm.$refs.refHeaderTable
    elemStore[`${prefix}colgroup`] = _vm.$refs.refHeaderColgroup
    elemStore[`${prefix}list`] = _vm.$refs.refHeaderTHead
    elemStore[`${prefix}xSpace`] = _vm.$refs.refHeaderXSpace
    elemStore[`${prefix}repair`] = _vm.$refs.refHeaderBorderRepair
  },
  destroyed() {
    const _vm = this
    const props = _vm
    const $xeTable = _vm.$parent as VxeTableConstructor & VxeTablePrivateMethods
    const internalData = $xeTable as unknown as TableInternalData

    const { fixedType } = props
    const { elemStore } = internalData
    const prefix = `${fixedType || 'main'}-header-`
    elemStore[`${prefix}wrapper`] = null
    elemStore[`${prefix}scroll`] = null
    elemStore[`${prefix}table`] = null
    elemStore[`${prefix}colgroup`] = null
    elemStore[`${prefix}list`] = null
    elemStore[`${prefix}xSpace`] = null
    elemStore[`${prefix}repair`] = null
  },
  render(h: CreateElement) {
    const _vm = this
    const props = _vm
    const $xeTable = _vm.$parent as VxeTableConstructor & VxeTablePrivateMethods
    const tableProps = $xeTable
    const tableReactData = $xeTable as unknown as TableReactData
    const tableInternalData = $xeTable as unknown as TableInternalData

    const { xID } = $xeTable
    const { fixedType, fixedColumn, tableColumn } = props
    const { headerColumn } = _vm as any

    const { mouseConfig } = tableProps
    const { isGroup, isColLoading, overflowX, scrollXLoad, dragColId } = tableReactData
    const { visibleColumn, fullColumnIdData, dragColObj } = tableInternalData

    const mouseOpts = $xeTable.computeMouseOpts
    const isHeaderRenderOptimize = $xeTable.computeIsHeaderRenderOptimize
    let renderHeaderList = headerColumn as VxeTableDefines.ColumnInfo[][]
    let renderColumnList = tableColumn as VxeTableDefines.ColumnInfo[]
    const isOptimizeMode = isHeaderRenderOptimize

    if (isGroup) {
      renderColumnList = visibleColumn
    } else {
      if (!isOptimizeMode || (!isColLoading && (fixedType || !overflowX))) {
        renderColumnList = visibleColumn
      }

      if (fixedType) {
        // 如果是使用优化模式
        if (isOptimizeMode) {
          renderColumnList = fixedColumn || []
        }
      }
      renderHeaderList = [renderColumnList]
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
                renderHeaderList = [[dragColObj].concat(renderHeaderList[0])].concat(renderHeaderList.slice(1))
              } else if (dcIndex > lcIndex) {
                renderColumnList = renderColumnList.concat([dragColObj])
                renderHeaderList = [renderHeaderList[0].concat([dragColObj])].concat(renderHeaderList.slice(1))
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
        class: ['vxe-table--header-wrapper', fixedType ? `fixed-${fixedType}--wrapper` : 'body--wrapper'],
        attrs: {
          xid: xID
        }
      },
      [
        h(
          'div',
          {
            ref: 'refHeaderScroll',
            class: 'vxe-table--header-inner-wrapper',
            on: {
              scroll(evnt: Event) {
                $xeTable.triggerHeaderScrollEvent(evnt, fixedType)
              }
            }
          },
          [
            fixedType
              ? renderEmptyElement($xeTable)
              : h('div', {
                ref: 'refHeaderXSpace',
                class: 'vxe-body--x-space'
              }),
            h(
              'table',
              {
                ref: 'refHeaderTable',
                class: 'vxe-table--header',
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
                    ref: 'refHeaderColgroup'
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
                 * 头部
                 */
                h(
                  'thead',
                  {
                    ref: 'refHeaderTHead'
                  },
                  renderHeads(h, _vm, isGroup, isOptimizeMode, renderHeaderList, renderColumnList)
                )
              ]
            ),
            hasEnableConf(mouseConfig, mouseOpts) && mouseOpts.area
              ? h(
                'div',
                {
                  class: 'vxe-table--cell-area',
                  attrs: {
                    xid: xID
                  }
                },
                [
                  h('span', {
                    class: 'vxe-table--cell-main-area'
                  }),
                  h('span', {
                    class: 'vxe-table--cell-clip-area'
                  }),
                  h('span', {
                    class: 'vxe-table--cell-extend-area'
                  }),
                  h('span', {
                    class: 'vxe-table--cell-multi-area'
                  }),
                  h('span', {
                    class: 'vxe-table--cell-active-area'
                  }),
                  h('span', {
                    class: 'vxe-table--cell-col-status-area'
                  })
                ]
              )
              : renderEmptyElement($xeTable)
          ]
        )
      ]
    )
  },
  methods: {
    uploadColumn() {
      const _vm = this
      const $xeTable = _vm.$parent as VxeTableConstructor & VxeTablePrivateMethods
      const tableProps = $xeTable
      const tableReactData = $xeTable as unknown as TableReactData
      const tableInternalData = $xeTable as unknown as TableInternalData

      const props = _vm

      const { showCustomHeader } = tableProps
      const { collectColumn, visibleColumn } = tableInternalData
      const { tableGroupColumn } = props
      const { isGroup } = tableReactData
      let spanColumns: VxeTableDefines.ColumnInfo[][] = isGroup ? convertHeaderColumnToRows(tableGroupColumn) : []
      let visibleColgroups: VxeTableDefines.ColumnInfo[][] = []
      if (showCustomHeader && spanColumns.length > 1) {
        visibleColgroups = convertHeaderToGridRows(spanColumns)
        spanColumns = visibleColgroups
      }
      ;(_vm as any).headerColumn = spanColumns
      $xeTable.$nextTick(() => {
        $xeTable.dispatchEvent('columns-change', { visibleColgroups, collectColumn, visibleColumn }, null)
      })
    }
  }
}) /* define-vxe-component end */
