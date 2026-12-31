import { h, ref, Ref, PropType, inject, nextTick, onMounted, onUnmounted, VNode } from 'vue'
import { defineVxeComponent } from '../../ui/src/comp'
import XEUtils from 'xe-utils'
import { VxeUI } from '@vxe-ui/core'
import { getRowid, createHandleGetRowId, getCellRestHeight, syncFixedScrollTop } from './util'
import { updateCellTitle, getPropClass } from '../../ui/src/dom'
import { isEnableConf, getDefaultConfig, hasEnableConf } from '../../ui/src/utils'
import { getSlotVNs } from '../../ui/src/vn'

import type { VxeTablePrivateMethods, VxeTableConstructor, VxeTableDefines, VxeComponentSlotType, VxeColumnPropTypes } from '../../../types'

const { getI18n, renderer, renderEmptyElement } = VxeUI

const sourceType = 'table'
const renderType = 'body'

export default /* define-vxe-component start */ defineVxeComponent({
  name: 'VxeTableBody',
  props: {
    tableData: Array as PropType<any[]>,
    tableColumn: Array as PropType<VxeTableDefines.ColumnInfo[]>,
    fixedColumn: Array as PropType<VxeTableDefines.ColumnInfo[]>,
    fixedType: {
      type: String as PropType<'right' | 'left' | ''>,
      default: ''
    }
  },
  setup(props) {
    const $xeTable = inject('$xeTable', {} as VxeTableConstructor & VxeTablePrivateMethods)

    const { xID, props: tableProps, context: tableContext, reactData: tableReactData, internalData: tableInternalData } = $xeTable
    const {
      computeEditOpts,
      computeMouseOpts,
      computeCellOffsetWidth,
      computeAreaOpts,
      computeDefaultRowHeight,
      computeEmptyOpts,
      computeTooltipOpts,
      computeRadioOpts,
      computeExpandOpts,
      computeTreeOpts,
      computeCheckboxOpts,
      computeCellOpts,
      computeValidOpts,
      computeRowOpts,
      computeColumnOpts,
      computeRowDragOpts,
      computeResizableOpts,
      computeVirtualXOpts,
      computeVirtualYOpts,
      computeIsBodyRenderOptimize,
      computeRendererOpts,
      computeShowTreeLine
    } = $xeTable.getComputeMaps()

    const refElem = ref() as Ref<HTMLDivElement>
    const refBodyScroll = ref() as Ref<HTMLDivElement>
    const refBodyTable = ref() as Ref<HTMLTableElement>
    const refBodyColgroup = ref() as Ref<HTMLTableColElement>
    const refBodyTBody = ref() as Ref<HTMLTableSectionElement>
    const refBodyXSpace = ref() as Ref<HTMLDivElement>
    const refBodyYSpace = ref() as Ref<HTMLDivElement>
    const refBodyEmptyBlock = ref() as Ref<HTMLDivElement>

    // 滚动、拖动过程中不需要触发
    const isVMScrollProcess = () => {
      const { delayHover } = tableProps
      const { isDragResize } = tableReactData
      const { lastSTime } = tableInternalData
      return !!(isDragResize || (lastSTime && Date.now() < lastSTime + (delayHover as number)))
    }

    const renderLine = (rowid: string, params: VxeTableDefines.CellRenderBodyParams): VxeComponentSlotType[] => {
      const { column } = params
      const { treeConfig } = tableProps
      const { slots, treeNode } = column
      const lineVNs: VNode[] = []

      if (treeConfig && treeNode) {
        if (slots && (slots as any).line) {
          return $xeTable.callSlot((slots as any).line, params)
        }
        const treeOpts = computeTreeOpts.value
        const { fullAllDataRowIdData } = tableInternalData
        const { lineType } = treeOpts
        const rowRest = fullAllDataRowIdData.get(rowid)
        const treeLines = rowRest && rowRest.treeLines
        if (treeLines) {
          treeLines.forEach((item, i) => {
            lineVNs.push(
              h('span', {
                key: 'le' + i,
                class: ['vxe-table--tree-node-line', `type--${lineType || 'solid'}`, item.type],
                style: item.style
              })
            )
          })
        }
      }
      return lineVNs
    }

    const renderRows = (fixedType: 'left' | 'right' | '', isOptimizeMode: boolean, tableData: any[], tableColumn: VxeTableDefines.ColumnInfo[]) => {
      const $xeGrid = $xeTable.xeGrid
      const $xeGantt = $xeTable.xeGantt

      const { columnKey, resizable: allResizable, showOverflow: allShowOverflow, border, height, treeConfig, cellClassName: allCellClassName, cellStyle, align: allAlign, spanMethod, mouseConfig, editConfig, editRules, tooltipConfig, padding: allPadding, stripe, rowKey, highlightHoverRow, rowClassName, rowStyle } = tableProps
      const { tableData: reactTableData, tableColumn: reactTableColumn, hasFixedColumn, treeExpandedFlag, scrollXLoad, scrollYLoad, isAllOverflow, rowExpandedFlag, expandColumn, selectRadioRowId, pendingRowFlag, rowExpandHeightFlag, isRowGroupStatus, updateCheckboxFlag, insertRowFlag, dragRowId, overflowX, overflowY, mergeBodyFlag, calcCellHeightFlag, resizeHeightFlag, resizeWidthFlag, editStore, validErrorMaps, currColFlag } = tableReactData
      const { fullAllDataRowIdData, fullColumnIdData, treeExpandedMaps, pendingRowMaps, rowExpandedMaps, currentRowObj, currentRowId, selectCheckboxMaps, insertRowMaps, mergeBodyCellMaps, visibleColumn, afterFullData, mergeBodyList, scrollXStore, scrollYStore, keepUpdateFieldMaps, dragRowlObj, currentCol } = tableInternalData
      const checkboxOpts = computeCheckboxOpts.value
      const { checkField: checkboxCheckField } = checkboxOpts
      const radioOpts = computeRadioOpts.value
      const treeOpts = computeTreeOpts.value
      const editOpts = computeEditOpts.value
      const rowOpts = computeRowOpts.value
      const columnOpts = computeColumnOpts.value
      const showTreeLine = computeShowTreeLine.value
      const cellOpts = computeCellOpts.value
      const validOpts = computeValidOpts.value
      const tooltipOpts = computeTooltipOpts.value
      const resizableOpts = computeResizableOpts.value
      const virtualXOpts = computeVirtualXOpts.value
      const virtualYOpts = computeVirtualYOpts.value
      const rendererOpts = computeRendererOpts.value
      const rowDragOpts = computeRowDragOpts.value
      const defaultRowHeight = computeDefaultRowHeight.value
      const mouseOpts = computeMouseOpts.value
      const areaOpts = computeAreaOpts.value
      const cellOffsetWidth = computeCellOffsetWidth.value
      const { isAllColumnDrag, isAllRowDrag } = resizableOpts
      const { selectCellToRow } = areaOpts
      const { disabledMethod: dragDisabledMethod, isCrossDrag, isPeerDrag } = rowDragOpts
      const { verticalAlign: allVerticalAlign, minHeight, maxHeight } = cellOpts
      const customCellHeight = calcCellHeightFlag ? cellOpts.height || rowOpts.height : 0
      const isCsHeight = !!customCellHeight
      const showAllTip = tooltipOpts.showAll
      const { actived } = editStore
      const showValidTip = editRules && validOpts.showErrorMessage && (validOpts.message === 'default' ? height || reactTableData.length > 1 : validOpts.message === 'inline')
      const isMouseArea = hasEnableConf(mouseConfig, mouseOpts) && mouseOpts.area
      const useColKey = columnKey || scrollXLoad || scrollYLoad || columnOpts.useKey || rowOpts.useKey || columnOpts.drag
      const { transform, seqMode } = treeOpts
      const childrenField = treeOpts.children || treeOpts.childrenField
      const rows: any[] = []
      const { handleGetRowId } = createHandleGetRowId($xeTable)
      const isDeepRow = treeConfig || isRowGroupStatus

      const isFnRowStyle = rowStyle && XEUtils.isFunction(rowStyle)
      const isFnRowClassName = rowClassName && XEUtils.isFunction(rowClassName)

      let hasExpandColumnEllipsis: VxeColumnPropTypes.ShowOverflow = false
      if (expandColumn) {
        const { showOverflow } = expandColumn
        hasExpandColumnEllipsis = XEUtils.eqNull(showOverflow) ? isAllOverflow : showOverflow
      }

      // 列级渲染配置，避免每个单元格重复读取响应式列属性
      const columnMetas = tableData.length > 0
        ? tableColumn.map((column, $columnIndex) => {
          const { field, type, cellRender, editRender, align, showOverflow, className, treeNode, rowResize, padding, verticalAlign, slots } = column
          const colid = column.id
          const colRest = fullColumnIdData.get(colid) || ({} as VxeTableDefines.ColumnCacheItem)
          const renderOpts = editRender || cellRender
          const compConf = renderOpts && renderOpts.name ? rendererOpts[renderOpts.name] || renderer.get(renderOpts.name) : null
          const compCellClassName = compConf ? compConf.tableCellClassName || compConf.cellClassName : null
          const compCellStyle = compConf ? compConf.tableCellStyle || compConf.cellStyle : ''
          const cellPadding = getDefaultConfig(padding, allPadding === null ? cellOpts.padding : allPadding)
          const isAllCellPadding = cellPadding === true
          const cellOverflow = getDefaultConfig(showOverflow, allShowOverflow)
          const showEllipsis = (cellOverflow === true ? tooltipOpts.mode : cellOverflow) === 'ellipsis'
          const showTitle = (cellOverflow === true ? tooltipOpts.mode : cellOverflow) === 'title'
          const showTooltip = (cellOverflow === true ? tooltipOpts.mode : cellOverflow) === 'tooltip'
          const hasEllipsis = isAllOverflow || showTitle || showTooltip || showEllipsis
          const _columnIndex = colRest._index
          return {
            colid,
            field,
            type,
            className,
            slots,
            treeNode,
            rowResize,
            compCellClassName,
            compCellStyle,
            isEdit: isEnableConf(editRender),
            columnIndex: colRest.index,
            _columnIndex,
            fixedHiddenColumn: overflowX && (fixedType ? column.fixed !== fixedType : !!column.fixed),
            isCellPaddingTop: cellPadding ? isAllCellPadding || cellPadding.top !== false : false,
            isCellPaddingBottom: cellPadding ? isAllCellPadding || cellPadding.bottom !== false : false,
            isCellPaddingLeft: cellPadding ? isAllCellPadding || cellPadding.left !== false : false,
            isCellPaddingRight: cellPadding ? isAllCellPadding || cellPadding.right !== false : false,
            showEllipsis,
            showTitle,
            showTooltip,
            hasEllipsis,
            showResizable: XEUtils.isBoolean(column.resizable) ? column.resizable : columnOpts.resizable || allResizable,
            cellAlign: align || (compConf ? compConf.tableCellAlign : '') || allAlign,
            cellVerticalAlign: XEUtils.eqNull(verticalAlign) ? allVerticalAlign : verticalAlign,
            isAutoCellWidth: !column.resizeWidth && (column.minWidth === 'auto' || column.width === 'auto'),
            isLastColumn: $columnIndex === tableColumn.length - 1,
            isRowDragCell: rowOpts.drag ? (rowDragOpts.trigger === 'row' || (!!column.dragSort && rowDragOpts.trigger === 'cell')) : false,
            showAreaRowStatus: isMouseArea && !_columnIndex && selectCellToRow,
            isVNAutoHeight: !hasEllipsis && (scrollYLoad || scrollXLoad),
            renderWidth: column.renderWidth,
            tdKey: useColKey ? colid : $columnIndex
          }
        })
        : []

      tableData.forEach((row, $rowIndex) => {
        const rowid = handleGetRowId(row)
        const rowRest = fullAllDataRowIdData.get(rowid)
        const rowCellHeight = getCellRestHeight(rowRest || ({} as VxeTableDefines.RowCacheItem), cellOpts, rowOpts, defaultRowHeight)
        const isRsHeight = rowRest && !!(resizeHeightFlag && rowRest.resizeHeight > 0)
        let rowIndex = $rowIndex
        let rowLevel = 0
        let seq: string | number = $rowIndex + 1 // 默认值，避免未初始化完成时显示空或0
        let _rowIndex = -1
        const hasRowGroupAggregate = isRowGroupStatus && row.isAggregate
        const trOn: Record<string, any> = {}
        // 当前行事件
        if (rowOpts.isHover || highlightHoverRow) {
          trOn.onMouseover = (evnt: MouseEvent) => {
            if (isVMScrollProcess()) {
              return
            }
            $xeTable.triggerHoverEvent(evnt, { row, rowIndex })
          }
          trOn.onMouseleave = () => {
            if (isVMScrollProcess()) {
              return
            }
            $xeTable.clearHoverRow()
          }
        }
        if (rowRest) {
          rowIndex = rowRest.index
          _rowIndex = rowRest._index
          rowLevel = rowRest.level
          seq = rowRest.seq
          if (hasRowGroupAggregate || (treeConfig && transform && seqMode === 'increasing')) {
            seq = rowRest._index + 1
          } else if (treeConfig && seqMode === 'fixed') {
            seq = rowRest._tIndex + 1
          }
        }
        const params = isFnRowClassName || isFnRowStyle
          ? {
              $table: $xeTable,
              seq,
              rowid,
              fixed: fixedType,
              type: renderType,
              level: rowLevel,
              row,
              rowIndex,
              $rowIndex,
              _rowIndex
            }
          : null
        // 行是否被展开
        const isExpandRow = expandColumn && !!rowExpandedFlag && !!rowExpandedMaps.get(rowid)
        // 树节点是否被展开
        let isExpandTree = false
        let rowChildren = []
        let isNewRow = false
        if (editConfig) {
          isNewRow = !!insertRowFlag && insertRowMaps.has(rowid)
        }
        if (treeConfig && !scrollYLoad && !transform) {
          rowChildren = row[childrenField]
          isExpandTree = !!treeExpandedFlag && rowChildren && rowChildren.length > 0 && !!treeExpandedMaps.get(rowid)
        }
        // 拖拽行事件
        if (rowOpts.drag && !isRowGroupStatus && (!treeConfig || transform)) {
          trOn.onDragstart = $xeTable.handleRowDragDragstartEvent
          trOn.onDragend = $xeTable.handleRowDragDragendEvent
          trOn.onDragover = $xeTable.handleRowDragDragoverEvent
        }

        const trClass = [
          'vxe-body--row',
          isDeepRow ? `row--level-${rowLevel}` : '',
          {
            'row--stripe': stripe && (_rowIndex + 1) % 2 === 0,
            'is--new': isNewRow,
            'is--expand-row': isExpandRow,
            'is--expand-tree': isExpandTree,
            'row--new': isNewRow && (editOpts.showStatus || editOpts.showInsertStatus),
            'row--radio': radioOpts.highlight && selectRadioRowId === rowid,
            'row--checked': checkboxOpts.highlight && (checkboxCheckField ? XEUtils.get(row, checkboxCheckField) : (updateCheckboxFlag && selectCheckboxMaps.has(rowid))),
            'row--pending': !!pendingRowFlag && !!pendingRowMaps.get(rowid),
            'row--group': hasRowGroupAggregate,
            'row--current': currentRowId && currentRowObj && rowid === currentRowId
          },
          getPropClass(rowClassName, params)
        ]
        const tdVNs = tableColumn.map((column, $columnIndex) => {
          const colMeta = columnMetas[$columnIndex]
          const {
            colid,
            field,
            type,
            className,
            slots,
            treeNode,
            rowResize,
            compCellClassName,
            compCellStyle,
            isEdit,
            columnIndex,
            _columnIndex,
            isCellPaddingTop,
            isCellPaddingBottom,
            isCellPaddingLeft,
            isCellPaddingRight,
            showEllipsis,
            showTitle,
            showTooltip,
            hasEllipsis,
            showResizable,
            cellAlign,
            cellVerticalAlign,
            isAutoCellWidth,
            isLastColumn,
            isRowDragCell,
            showAreaRowStatus,
            isVNAutoHeight,
            renderWidth,
            tdKey
          } = colMeta
          let fixedHiddenColumn = colMeta.fixedHiddenColumn
          let isDirty
          const tdOns: any = {}
          const errorValidItem = validErrorMaps[`${rowid}:${colid}`]
          const tdAttrs: any = { colid }
          const cellParams: VxeTableDefines.CellRenderBodyParams & {
            $table: VxeTableConstructor<any> & VxeTablePrivateMethods
          } = {
            $table: $xeTable,
            $grid: $xeGrid,
            $gantt: $xeGantt,
            isEdit: false,
            seq,
            rowid,
            row,
            rowIndex,
            $rowIndex,
            _rowIndex,
            column,
            columnIndex,
            $columnIndex,
            _columnIndex,
            fixed: fixedType,
            source: sourceType,
            type: renderType,
            // 单选框/复选框
            checked: false,
            disabled: false,
            visible: false,
            // 复选框
            indeterminate: false,
            isHidden: !!fixedHiddenColumn,
            level: rowLevel,
            visibleData: afterFullData,
            data: reactTableData,
            items: tableData
          }
          let isDisabledDrag = false
          if (isRowDragCell) {
            isDisabledDrag = !!(dragDisabledMethod && dragDisabledMethod(cellParams))
          }
          // hover 进入事件
          if (showTitle || showTooltip || showAllTip || tooltipConfig) {
            tdOns.onMouseover = (evnt: MouseEvent) => {
              if (!isVMScrollProcess()) {
                if (showTitle) {
                  updateCellTitle(evnt.currentTarget, column)
                } else if (showTooltip || showAllTip) {
                  // 如果配置了显示 tooltip
                  $xeTable.triggerBodyTooltipEvent(evnt, cellParams)
                }
              }
              $xeTable.dispatchEvent('cell-mouseenter', Object.assign({ cell: evnt.currentTarget }, cellParams), evnt)
            }
          }
          // hover 退出事件
          if (showTooltip || showAllTip || tooltipConfig) {
            tdOns.onMouseleave = (evnt: MouseEvent) => {
              if (!isVMScrollProcess()) {
                if (showTooltip || showAllTip) {
                  $xeTable.handleTargetLeaveEvent(evnt)
                }
              }
              $xeTable.dispatchEvent('cell-mouseleave', Object.assign({ cell: evnt.currentTarget }, cellParams), evnt)
            }
          }
          // 按下事件处理
          if (isRowDragCell || checkboxOpts.range || hasEnableConf(mouseConfig, mouseOpts)) {
            tdOns.onMousedown = (evnt: MouseEvent) => {
              $xeTable.triggerCellMousedownEvent(evnt, cellParams)
            }
          }
          // 拖拽列事件
          if (isRowDragCell) {
            tdOns.onMouseup = $xeTable.triggerCellMouseupEvent
          }
          // 点击事件处理
          tdOns.onClick = (evnt: MouseEvent) => {
            $xeTable.triggerCellClickEvent(evnt, cellParams)
          }
          // 双击事件处理
          tdOns.onDblclick = (evnt: MouseEvent) => {
            $xeTable.triggerCellDblclickEvent(evnt, cellParams)
          }
          let isMergeCell = false
          let mergeColspan = 1
          let mergeRowspan = 1
          // 合并行或列
          if (mergeBodyFlag && mergeBodyList.length) {
            const spanRest = mergeBodyCellMaps.get(`${_rowIndex}:${_columnIndex}`)
            if (spanRest) {
              const { rowspan, colspan } = spanRest
              if (!rowspan || !colspan) {
                return renderEmptyElement($xeTable)
              }
              if (rowspan > 1) {
                isMergeCell = true
                mergeRowspan = rowspan
                tdAttrs.rowspan = rowspan
              }
              if (colspan > 1) {
                isMergeCell = true
                mergeColspan = colspan
                tdAttrs.colspan = colspan
              }
            }
          } else if (spanMethod) {
            // 自定义合并行或列的方法
            const { rowspan = 1, colspan = 1 } = spanMethod(cellParams) || {}
            if (!rowspan || !colspan) {
              return renderEmptyElement($xeTable)
            }
            if (rowspan > 1) {
              isMergeCell = true
              mergeRowspan = rowspan
              tdAttrs.rowspan = rowspan
            }
            if (colspan > 1) {
              isMergeCell = true
              mergeColspan = colspan
              tdAttrs.colspan = colspan
            }
          }
          // 如果被合并不可隐藏
          if (fixedHiddenColumn && isMergeCell) {
            if (tdAttrs.colspan > 1 || tdAttrs.rowspan > 1) {
              fixedHiddenColumn = false
            }
          }
          // 如果编辑列开启显示状态
          if (!fixedHiddenColumn && editConfig && (editOpts.showStatus || editOpts.showUpdateStatus) && keepUpdateFieldMaps.has(field)) {
            isDirty = $xeTable.isUpdateByRow(row, field)
          }

          let cellHeight = rowCellHeight

          let isVNPreEmptyStatus = false
          if (!isMergeCell) {
            if (dragRowId && dragRowlObj ? dragRowId !== rowid : true) {
              if (overflowY && scrollYLoad && reactTableData.length > 16 && !treeConfig && !virtualYOpts.immediate && (_rowIndex < scrollYStore.visibleStartIndex - scrollYStore.preloadSize || _rowIndex > scrollYStore.visibleEndIndex + scrollYStore.preloadSize)) {
                isVNPreEmptyStatus = true
              } else if (overflowX && scrollXLoad && reactTableColumn.length > 10 && !virtualXOpts.immediate && !column.fixed && (_columnIndex < scrollXStore.visibleStartIndex - scrollXStore.preloadSize || _columnIndex > scrollXStore.visibleEndIndex + scrollXStore.preloadSize)) {
                isVNPreEmptyStatus = true
              }
            }
          }

          if (rowRest && mergeRowspan > 1) {
            const mEndRow = afterFullData[_rowIndex + mergeRowspan - 1]
            if (mEndRow) {
              const meRowRest = fullAllDataRowIdData.get(getRowid($xeTable, mEndRow))
              if (meRowRest) {
                cellHeight += meRowRest.oTop + getCellRestHeight(meRowRest, cellOpts, rowOpts, defaultRowHeight) - rowRest.oTop - rowCellHeight
              }
            }
          }

          const tdStyle: Record<string, string> = {}
          const tcStyle: Record<string, string> = {}
          if (maxHeight) {
            tcStyle.maxHeight = maxHeight + 'px'
          }

          if (hasEllipsis && resizeWidthFlag) {
            let mergeColWidth = 0
            if (mergeColspan > 1) {
              for (let index = 1; index < mergeColspan; index++) {
                const nextColumn = visibleColumn[columnIndex + index]
                if (nextColumn) {
                  mergeColWidth += nextColumn.renderWidth
                }
              }
            }
            tcStyle.width = renderWidth + mergeColWidth - cellOffsetWidth + 'px'
          }
          if (scrollYLoad || scrollXLoad || hasEllipsis || isCsHeight || isRsHeight) {
            tcStyle.height = cellHeight + 'px'
            tdStyle['--vxe-ui-table-cell-height'] = cellHeight + 'px'
          } else {
            tcStyle.minHeight = cellHeight + 'px'
          }
          if (minHeight) {
            tcStyle.minHeight = minHeight + 'px'
          }

          const tdVNs: VxeComponentSlotType[] = []
          if (fixedHiddenColumn && isAllOverflow) {
            tdVNs.push(
              h('div', {
                key: 'tc',
                class: [
                  'vxe-cell',
                  {
                    'c--title': showTitle,
                    'c--tooltip': showTooltip,
                    'c--ellipsis': showEllipsis
                  }
                ],
                style: tcStyle
              })
            )
          } else {
            // 渲染单元格
            if (treeConfig && showTreeLine) {
              tdVNs.push(...renderLine(rowid, cellParams))
            }
            const clVNs: VxeComponentSlotType[] = []
            if (!isVNPreEmptyStatus) {
              clVNs.push(
                h(
                  'div',
                  {
                    colid,
                    rowid,
                    class: 'vxe-cell--wrapper vxe-body-cell--wrapper'
                  },
                  column.renderCell(cellParams)
                )
              )
            }
            tdVNs.push(
              h(
                'div',
                {
                  key: 'tc',
                  class: [
                    'vxe-cell',
                    {
                      'c--title': showTitle,
                      'c--tooltip': showTooltip,
                      'c--ellipsis': showEllipsis
                    }
                  ],
                  style: tcStyle,
                  title: showTitle ? $xeTable.getCellLabel(row, column) : null
                },
                clVNs
              )
            )
            if (showValidTip && errorValidItem) {
              const errRule = errorValidItem.rule
              const validSlot = slots ? slots.valid : null
              const validParams = { ...cellParams, ...errorValidItem, rule: errorValidItem }
              tdVNs.push(
                h(
                  'div',
                  {
                    key: 'tcv',
                    class: ['vxe-cell--valid-error-tip', getPropClass(validOpts.className, validParams)],
                    style:
                      errRule && errRule.maxWidth
                        ? {
                            width: errRule.maxWidth + 'px'
                          }
                        : null
                  },
                  [
                    h(
                      'div',
                      {
                        class: `vxe-cell--valid-error-wrapper vxe-cell--valid-error-theme-${validOpts.theme || 'normal'}`
                      },
                      [
                        validSlot
                          ? $xeTable.callSlot(validSlot, validParams)
                          : [
                              h(
                                'span',
                                {
                                  class: 'vxe-cell--valid-error-msg'
                                },
                                errorValidItem.content
                              )
                            ]
                      ]
                    )
                  ]
                )
              )
            }
          }

          if (!fixedHiddenColumn && showResizable && isAllColumnDrag) {
            tdVNs.push(
              h('div', {
                key: 'tcc',
                class: [
                  'vxe-cell--col-resizable',
                  {
                    'is--line': !border || border === 'none'
                  }
                ],
                onMousedown: (evnt: MouseEvent) => $xeTable.handleColResizeMousedownEvent(evnt, fixedType, cellParams),
                onDblclick: (evnt: MouseEvent) => $xeTable.handleColResizeDblclickEvent(evnt, cellParams)
              })
            )
          }

          if ((rowResize || isAllRowDrag) && rowOpts.resizable) {
            tdVNs.push(
              h('div', {
                key: 'tcr',
                class: 'vxe-cell--row-resizable',
                onMousedown: (evnt: MouseEvent) => $xeTable.handleRowResizeMousedownEvent(evnt, cellParams),
                onDblclick: (evnt: MouseEvent) => $xeTable.handleRowResizeDblclickEvent(evnt, cellParams)
              })
            )
          }

          return h(
            'td',
            {
              class: [
                'vxe-table--column vxe-body--column',
                colid,
                cellVerticalAlign ? `col--vertical-${cellVerticalAlign}` : '',
                cellAlign ? `col--${cellAlign}` : '',
                type ? `col--${type}` : '',
                {
                  'col--last': isLastColumn,
                  'col--tree-node': treeNode,
                  'col--edit': isEdit,
                  'col--ellipsis': hasEllipsis,
                  'col--cs-height': isCsHeight,
                  'col--rs-height': isRsHeight,
                  'col--to-row': showAreaRowStatus,
                  'col--auto-height': isVNAutoHeight,
                  'col--max-height': maxHeight,
                  'fixed--width': !isAutoCellWidth,
                  'fixed--hidden': fixedHiddenColumn,
                  'is--pg-top': isCellPaddingTop,
                  'is--pg-bottom': isCellPaddingBottom,
                  'is--pg-left': isCellPaddingLeft,
                  'is--pg-right': isCellPaddingRight,
                  'is--progress': (fixedHiddenColumn && isAllOverflow) || isVNPreEmptyStatus,
                  'is--drag-cell': isRowDragCell && (isCrossDrag || isPeerDrag || !rowLevel),
                  'is--drag-disabled': isDisabledDrag,
                  'col--dirty': isDirty,
                  'col--active': editConfig && isEdit && actived.row === row && (actived.column === column || editOpts.mode === 'row'),
                  'col--valid-error': !!errorValidItem,
                  'show--valid-bg': errorValidItem && validOpts.showErrorBackground,
                  'col--current': currColFlag && currentCol === column
                },
                getPropClass(compCellClassName, cellParams),
                getPropClass(className, cellParams),
                getPropClass(allCellClassName, cellParams)
              ],
              key: tdKey,
              ...tdAttrs,
              style: Object.assign(tdStyle, XEUtils.isFunction(compCellStyle) ? compCellStyle(cellParams) : compCellStyle, XEUtils.isFunction(cellStyle) ? cellStyle(cellParams) : cellStyle),
              ...tdOns
            },
            isOptimizeMode && fixedHiddenColumn ? [] : tdVNs
          )
        })
        rows.push(
          h(
            'tr',
            {
              class: trClass,
              rowid: rowid,
              style: isFnRowStyle ? rowStyle(params as any) : (rowStyle || null),
              key: rowKey || rowOpts.useKey || rowOpts.drag || columnOpts.drag || isRowGroupStatus || treeConfig ? rowid : $rowIndex,
              ...trOn
            },
            tdVNs
          )
        )
        // 如果行被展开了
        if (isExpandRow) {
          const expandOpts = computeExpandOpts.value
          const { height: expandHeight, padding, mode: expandMode } = expandOpts
          if (expandMode === 'fixed') {
            const currExpHeight = rowRest ? rowRest.expandHeight : 0
            let expHeight = 0
            if (rowExpandHeightFlag) {
              if (currExpHeight || expandHeight) {
                expHeight = (currExpHeight || expandHeight || 0) + 1
              }
            }
            rows.push(
              h(
                'tr',
                {
                  class: 'vxe-body--row-expanded-place',
                  key: `expand_${rowid}`,
                  rowid
                },
                [
                  h('td', {
                    class: 'vxe-body--row-expanded-place-column',
                    colspan: tableColumn.length,
                    style: {
                      height: `${expHeight}px`
                    }
                  })
                ]
              )
            )
          } else {
            const cellStyle: any = {}
            if (expandHeight) {
              cellStyle.height = `${expandHeight}px`
            }
            if (treeConfig) {
              cellStyle.paddingLeft = `calc(${rowLevel} * var(--vxe-ui-table-current-tree-node-indent) + 30px)`
            }
            const colid = expandColumn.id
            const colRest = fullColumnIdData.get(colid) || ({} as VxeTableDefines.ColumnCacheItem)
            let columnIndex = -1
            let $columnIndex = -1
            let _columnIndex = -1
            if (colRest) {
              columnIndex = colRest.index
              $columnIndex = colRest.$index
              _columnIndex = colRest._index
            }
            const expandParams: VxeTableDefines.CellRenderDataParams = {
              $table: $xeTable,
              $grid: $xeGrid,
              $gantt: $xeGantt,
              seq,
              column: expandColumn as VxeTableDefines.ColumnInfo,
              columnIndex,
              $columnIndex,
              _columnIndex,
              fixed: fixedType,
              source: sourceType,
              type: renderType,
              level: rowLevel,
              row,
              rowid,
              rowIndex,
              $rowIndex,
              _rowIndex,
              // 单选框/复选框
              checked: false,
              disabled: false,
              visible: false,
              // 复选框
              indeterminate: false,
              isHidden: false,
              isEdit: false,
              visibleData: [],
              data: [],
              items: []
            }
            rows.push(
              h(
                'tr',
                {
                  class: [
                    'vxe-body--expanded-row',
                    {
                      'is--padding': padding
                    }
                  ],
                  key: `expand_${rowid}`
                },
                [
                  h(
                    'td',
                    {
                      class: [
                        'vxe-body--expanded-column',
                        {
                          'fixed--hidden': fixedType && !hasFixedColumn,
                          'col--ellipsis': hasExpandColumnEllipsis
                        }
                      ],
                      colspan: tableColumn.length
                    },
                    [
                      h(
                        'div',
                        {
                          class: [
                            'vxe-body--expanded-cell',
                            {
                              'is--ellipsis': expandHeight
                            }
                          ],
                          style: cellStyle
                        },
                        [expandColumn.renderData(expandParams)]
                      )
                    ]
                  )
                ]
              )
            )
          }
        }
        // 如果是树形表格
        if (isExpandTree) {
          rows.push(...renderRows(fixedType, isOptimizeMode, rowChildren, tableColumn))
        }
      })
      return rows
    }

    onMounted(() => {
      nextTick(() => {
        const { fixedType } = props
        const { elemStore } = tableInternalData
        const prefix = `${fixedType || 'main'}-body-`
        elemStore[`${prefix}wrapper`] = refElem
        elemStore[`${prefix}scroll`] = refBodyScroll
        elemStore[`${prefix}table`] = refBodyTable
        elemStore[`${prefix}colgroup`] = refBodyColgroup
        elemStore[`${prefix}list`] = refBodyTBody
        elemStore[`${prefix}xSpace`] = refBodyXSpace
        elemStore[`${prefix}ySpace`] = refBodyYSpace
        elemStore[`${prefix}emptyBlock`] = refBodyEmptyBlock
        if (fixedType) {
          syncFixedScrollTop(elemStore)
        }
      })
    })

    onUnmounted(() => {
      const { fixedType } = props
      const { elemStore } = tableInternalData
      const prefix = `${fixedType || 'main'}-body-`
      elemStore[`${prefix}wrapper`] = null
      elemStore[`${prefix}scroll`] = null
      elemStore[`${prefix}table`] = null
      elemStore[`${prefix}colgroup`] = null
      elemStore[`${prefix}list`] = null
      elemStore[`${prefix}xSpace`] = null
      elemStore[`${prefix}ySpace`] = null
      elemStore[`${prefix}emptyBlock`] = null
    })

    const renderVN = () => {
      const { slots } = tableContext
      const $xeGrid = $xeTable.xeGrid
      const $xeGantt = $xeTable.xeGantt

      const { fixedColumn, fixedType, tableColumn } = props
      const { mouseConfig } = tableProps
      const { isGroup, tableData, isColLoading, overflowX, scrollXLoad, scrollYLoad, dragRowId, dragColId } = tableReactData
      const { visibleColumn, fullAllDataRowIdData, fullColumnIdData, dragRowlObj, dragColObj } = tableInternalData
      const emptyOpts = computeEmptyOpts.value
      const mouseOpts = computeMouseOpts.value
      const isBodyRenderOptimize = computeIsBodyRenderOptimize.value

      let renderDataList = tableData
      let renderColumnList = tableColumn as VxeTableDefines.ColumnInfo[]
      const isOptimizeMode = isBodyRenderOptimize

      if (!isColLoading && (fixedType || !overflowX)) {
        renderColumnList = visibleColumn
      }

      if (fixedType) {
        if (isOptimizeMode) {
          renderColumnList = fixedColumn || []
        }
      }

      // 行拖拽
      if (scrollYLoad && (dragRowId && dragRowlObj)) {
        if (renderDataList.length > 2) {
          const dRowRest = fullAllDataRowIdData.get(dragRowId)
          if (dRowRest) {
            const drIndex = dRowRest._index
            const firstRow = renderDataList[0]
            const lastRow = renderDataList[renderDataList.length - 1]
            const firstRowRest = fullAllDataRowIdData.get(getRowid($xeTable, firstRow))
            const lastRowRest = fullAllDataRowIdData.get(getRowid($xeTable, lastRow))
            if (firstRowRest && lastRowRest) {
              const frIndex = firstRowRest._index
              const lrIndex = lastRowRest._index
              if (drIndex < frIndex) {
                renderDataList = [dragRowlObj].concat(renderDataList)
              } else if (drIndex > lrIndex) {
                renderDataList = renderDataList.concat([dragRowlObj])
              }
            }
          }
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

      let emptyContent: string | VxeComponentSlotType | VxeComponentSlotType[]
      const emptySlot = slots ? slots.empty : null
      const emptyParams = { $table: $xeTable, $grid: $xeGrid, $gantt: $xeGantt }
      if (emptySlot) {
        emptyContent = $xeTable.callSlot(emptySlot, emptyParams)
      } else {
        const rendererOpts = computeRendererOpts.value
        const compConf = emptyOpts.name ? rendererOpts[emptyOpts.name] || renderer.get(emptyOpts.name) : null
        const rtEmptyView = compConf ? compConf.renderTableEmpty || compConf.renderTableEmptyView || compConf.renderEmpty : null
        if (rtEmptyView) {
          emptyContent = getSlotVNs(rtEmptyView(emptyOpts, emptyParams))
        } else {
          emptyContent = tableProps.emptyText || getI18n('vxe.table.emptyText')
        }
      }

      return h(
        'div',
        {
          ref: refElem,
          class: ['vxe-table--body-wrapper', fixedType ? `fixed-${fixedType}--wrapper` : 'body--wrapper'],
          xid: xID
        },
        [
          h(
            'div',
            {
              ref: refBodyScroll,
              class: 'vxe-table--body-inner-wrapper',
              onScroll(evnt) {
                $xeTable.triggerBodyScrollEvent(evnt, fixedType)
              }
            },
            [
              fixedType
                ? renderEmptyElement($xeTable)
                : h('div', {
                  ref: refBodyXSpace,
                  class: 'vxe-body--x-space'
                }),
              h('div', {
                ref: refBodyYSpace,
                class: 'vxe-body--y-space'
              }),
              h(
                'table',
                {
                  ref: refBodyTable,
                  class: 'vxe-table--body',
                  xid: xID,
                  cellspacing: 0,
                  cellpadding: 0,
                  border: 0,
                  xvm: isOptimizeMode ? '1' : null
                },
                [
                  /**
                   * 列宽
                   */
                  h(
                    'colgroup',
                    {
                      ref: refBodyColgroup
                    },
                    renderColumnList.map((column, $columnIndex) => {
                      return h('col', {
                        name: column.id,
                        key: $columnIndex,
                        style: {
                          width: `${column.renderWidth}px`
                        }
                      })
                    })
                  ),
                  /**
                   * 内容
                   */
                  h(
                    'tbody',
                    {
                      ref: refBodyTBody
                    },
                    renderRows(fixedType, isOptimizeMode, renderDataList, renderColumnList)
                  )
                ]
              ),
              h('div', {
                class: 'vxe-table--checkbox-range'
              }),
              hasEnableConf(mouseConfig, mouseOpts) && mouseOpts.area
                ? h(
                  'div',
                  {
                    class: 'vxe-table--cell-area',
                    xid: xID
                  },
                  [
                    h(
                      'span',
                      {
                        class: 'vxe-table--cell-main-area'
                      },
                      mouseOpts.extension
                        ? [
                            h('span', {
                              class: 'vxe-table--cell-main-area-btn',
                              onDblclick (evnt: MouseEvent) {
                                if ($xeTable.triggerCellAreaExtendDblclickEvent) {
                                  $xeTable.triggerCellAreaExtendDblclickEvent(evnt, { $table: $xeTable, fixed: fixedType, type: renderType })
                                }
                              },
                              onMousedown(evnt: MouseEvent) {
                                if ($xeTable.triggerCellAreaExtendMousedownEvent) {
                                  $xeTable.triggerCellAreaExtendMousedownEvent(evnt, { $table: $xeTable, fixed: fixedType, type: renderType })
                                }
                              }
                            })
                          ]
                        : []
                    ),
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
                      class: 'vxe-table--cell-row-status-area'
                    })
                  ]
                )
                : renderEmptyElement($xeTable),
              !fixedType
                ? h(
                  'div',
                  {
                    class: 'vxe-table--empty-block',
                    ref: refBodyEmptyBlock
                  },
                  [
                    h(
                      'div',
                      {
                        class: 'vxe-table--empty-content'
                      },
                      emptyContent
                    )
                  ]
                )
                : renderEmptyElement($xeTable)
            ]
          )
        ]
      )
    }

    return renderVN
  }
}) /* define-vxe-component end */
