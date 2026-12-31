import { CreateElement, VNode } from 'vue'
import XEUtils from 'xe-utils'
import { VxeUI } from '@vxe-ui/core'
import { getDefaultConfig, getFuncText, hasEnableConf, isEnableConf } from '../../ui/src/utils'
import { initTpImg, toCssUnit } from '../../ui/src/dom'
import { createReactData, createInternalData, createHandleGetRowId, getCalcHeight, hasDeepKey, getRefElem } from './util'
import methods from './methods'
import TableBodyComponent from './body'
import TableHeaderComponent from './header'
import TableFooterComponent from './footer'
import { tableComponenProps } from './props'
import { getSlotVNs } from '../../ui/src/vn'
import { createComponentLog } from '../../ui/src/log'
import { crossTableDragRowGlobal, getCrossTableDragRowInfo } from './store'
import TableCustomPanelComponent from '../module/custom/panel'
import TableFilterPanelComponent from '../module/filter/panel'
import TableImportPanelComponent from '../module/export/import-panel'
import TableExportPanelComponent from '../module/export/export-panel'
import TableMenuPanelComponent from '../module/menu/panel'

import filterMixin from '../module/filter/mixin'
import menuMixin from '../module/menu/mixin'
import editMixin from '../module/edit/mixin'
import exportMixin from '../module/export/mixin'
import keyboardMixin from '../module/keyboard/mixin'
import validatorMixin from '../module/validator/mixin'
import customMixin from '../module/custom/mixin'

import type { VxeTabsConstructor, VxeTabsPrivateMethods, VxeComponentStyleType, VxeModalConstructor, VxeModalMethods, VxeUseSizeComputed, VxeUseVScrollbarComputed, VxeUseInitVScrollbarComputed } from 'vxe-pc-ui'
import type { VxeTableConstructor, VxeTablePrivateMethods, VxeTablePropTypes, TableInternalData, TableReactData, VxeTableDefines } from '../../../types'

const { warnLog, errLog } = createComponentLog('table')

const { getConfig, getIcon, getI18n, renderer, globalResize, dbUtils, globalEvents, domUtils, globalMixins, renderEmptyElement } = VxeUI

const customStorageKey = 'VXE_CUSTOM_STORE'

function bindScrollbarResize($xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  const internalData = $xeTable as unknown as TableInternalData

  const { elemStore } = internalData
  const isVScrollbar = $xeTable.computeIsVScrollbar
  if (isVScrollbar) {
    const el = $xeTable.$refs.refElem as HTMLDivElement
    const viewInnerEl = getRefElem(elemStore['main-body-table'])
    const viewXSpaceEl = getRefElem(elemStore['main-body-xSpace'])
    const viewYSpaceEl = getRefElem(elemStore['main-body-ySpace'])
    const scrollObserver = globalResize.create(() => {
      ;($xeTable as any).reScrollFlag++
    })
    if (el) {
      scrollObserver.observe(el)
    }
    if (viewInnerEl) {
      scrollObserver.observe(viewInnerEl)
    }
    if (viewXSpaceEl) {
      scrollObserver.observe(viewXSpaceEl)
    }
    if (viewYSpaceEl) {
      scrollObserver.observe(viewYSpaceEl)
    }
    internalData.scrollObserver = scrollObserver
  }
}

function handleAutoResizeChange($xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  const props = $xeTable
  const internalData = $xeTable as unknown as TableInternalData

  const { resizeObserver } = internalData
  if (props.autoResize) {
    if (!resizeObserver) {
      const el = $xeTable.$refs.refElem as HTMLDivElement
      const parentEl = $xeTable.getParentElem()
      const resizeObserver = globalResize.create(() => {
        if (props.autoResize) {
          $xeTable.handleResizeEvent()
        }
      })
      if (el) {
        resizeObserver.observe(el)
      }
      if (parentEl) {
        resizeObserver.observe(parentEl)
      }
      internalData.resizeObserver = resizeObserver
    }
  } else if (resizeObserver) {
    resizeObserver.disconnect()
    internalData.resizeObserver = undefined
  }
}

function handleUpdateMergeBodyCells($xeTable: VxeTableConstructor & VxeTablePrivateMethods, merges: VxeTableDefines.MergeOptions | VxeTableDefines.MergeOptions[]) {
  const internalData = $xeTable as unknown as TableInternalData

  const { mergeBodyMaps, mergeBodyCellMaps, mergeBodyRowMaps, mergeBodyColMaps } = internalData
  mergeBodyMaps.clear()
  mergeBodyCellMaps.clear()
  mergeBodyRowMaps.clear()
  mergeBodyColMaps.clear()
  internalData.mergeBodyList = []
  $xeTable.setMergeCells(merges)
}

function handleUpdateMergeHeaderCells($xeTable: VxeTableConstructor & VxeTablePrivateMethods, merges: VxeTableDefines.MergeOptions | VxeTableDefines.MergeOptions[]) {
  const internalData = $xeTable as unknown as TableInternalData

  const { mergeHeaderMaps, mergeHeaderCellMaps, mergeHeaderRowMaps, mergeHeaderColMaps } = internalData
  mergeHeaderMaps.clear()
  mergeHeaderCellMaps.clear()
  mergeHeaderRowMaps.clear()
  mergeHeaderColMaps.clear()
  internalData.mergeHeaderList = []
  $xeTable.setMergeHeaderCells(merges)
}

function handleUpdateMergeFooterCells($xeTable: VxeTableConstructor & VxeTablePrivateMethods, merges: VxeTableDefines.MergeOptions | VxeTableDefines.MergeOptions[]) {
  const internalData = $xeTable as unknown as TableInternalData

  const { mergeFooterMaps, mergeFooterCellMaps, mergeFooterRowMaps, mergeFooterColMaps } = internalData
  mergeFooterMaps.clear()
  mergeFooterCellMaps.clear()
  mergeFooterRowMaps.clear()
  mergeFooterColMaps.clear()
  internalData.mergeFooterList = []
  $xeTable.setMergeFooterCells(merges)
}

function handleKeyField($xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  const internalData = $xeTable as unknown as TableInternalData

  const keyField = $xeTable.computeRowField
  internalData.currKeyField = keyField
  internalData.isCurrDeepKey = hasDeepKey(keyField)
}

function updateColumnAllOverflow($xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  const props = $xeTable
  const reactData = $xeTable as unknown as TableReactData
  const internalData = $xeTable as unknown as TableInternalData

  const { showOverflow } = props
  const { isGroup } = reactData
  const { fullAllDataRowIdData, tableFullColumn, collectColumn } = internalData
  let isAllOverflow = !!showOverflow
  const handleFunc = (column: VxeTableDefines.ColumnInfo) => {
    if (isAllOverflow && column.showOverflow === false) {
      isAllOverflow = false
    }
  }
  if (isGroup) {
    XEUtils.eachTree(collectColumn, handleFunc)
  } else {
    tableFullColumn.forEach(handleFunc)
  }
  fullAllDataRowIdData.forEach((rowRest: VxeTableDefines.RowCacheItem) => {
    rowRest.height = 0
  })
  reactData.isAllOverflow = isAllOverflow
}

/**
 * 渲染浮固定列
 * 分别渲染左边固定列和右边固定列
 * 如果宽度足够情况下，则不需要渲染固定列
 */
function renderViewFixed(h: CreateElement, $xeTable: VxeTableConstructor & VxeTablePrivateMethods, fixedType: any) {
  const props = $xeTable
  const reactData = $xeTable as unknown as TableReactData

  const { showHeader, showFooter } = props
  const { tableData, tableColumn, tableGroupColumn, columnStore, footerTableData } = reactData
  const scrollbarOpts = $xeTable.computeScrollbarOpts
  const scrollbarXOpts = $xeTable.computeScrollbarXOpts
  const scrollbarYOpts = $xeTable.computeScrollbarYOpts
  const scrollXVisible = $xeTable.computeScrollXVisible
  const scrollYVisible = $xeTable.computeScrollYVisible
  const { overscrollBehavior: overscrollXBehavior } = scrollbarXOpts
  const { overscrollBehavior: overscrollYBehavior } = scrollbarYOpts
  const isFixedLeft = fixedType === 'left'
  const fixedColumn = isFixedLeft ? columnStore.leftList : columnStore.rightList
  const osXBehavior = XEUtils.eqNull(overscrollXBehavior) ? scrollbarOpts.overscrollBehavior : overscrollXBehavior
  const osYBehavior = XEUtils.eqNull(overscrollYBehavior) ? scrollbarOpts.overscrollBehavior : overscrollYBehavior
  return h(
    'div',
    {
      ref: isFixedLeft ? 'refLeftContainer' : 'refRightContainer',
      class: [
        `vxe-table--fixed-${fixedType}-wrapper`,
        `sx--${scrollXVisible === false || scrollXVisible === 'hidden' ? 'hidden' : 'visible'}`,
        `sy--${scrollYVisible === false || scrollYVisible === 'hidden' ? 'hidden' : 'visible'}`,
        {
          [`x-ob--${osXBehavior}`]: osXBehavior,
          [`y-ob--${osYBehavior}`]: osYBehavior
        }
      ]
    },
    [
      showHeader
        ? h(TableHeaderComponent, {
          props: {
            fixedType,
            tableData,
            tableColumn,
            tableGroupColumn,
            fixedColumn
          },
          ref: `${fixedType}Header`
        })
        : renderEmptyElement($xeTable),
      h(TableBodyComponent, {
        props: {
          fixedType,
          tableData,
          tableColumn,
          fixedColumn
        },
        ref: `${fixedType}Body`
      }),
      showFooter
        ? h(TableFooterComponent, {
          props: {
            footerTableData,
            tableColumn,
            fixedColumn,
            fixedType
          },
          ref: `${fixedType}Footer`
        })
        : renderEmptyElement($xeTable)
    ]
  )
}

function renderEmptyBody(h: CreateElement, $xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  const slots = $xeTable.$scopedSlots
  const $xeGrid = $xeTable.$xeGrid
  const $xeGantt = $xeTable.$xeGantt

  const emptyOpts = $xeTable.computeEmptyOpts
  const emptySlot = slots.empty
  let emptyContent: any = ''
  const emptyParams = { $table: $xeTable, $grid: $xeGrid, $gantt: $xeGantt }
  if (emptySlot) {
    emptyContent = emptySlot.call($xeTable, emptyParams)
  } else {
    const rendererOpts = $xeTable.computeRendererOpts
    const compConf = emptyOpts.name ? rendererOpts[emptyOpts.name] || renderer.get(emptyOpts.name) : null
    const rtEmptyView = compConf ? compConf.renderTableEmpty || compConf.renderTableEmptyView || compConf.renderEmpty : null
    if (rtEmptyView) {
      emptyContent = getSlotVNs(rtEmptyView.call($xeTable, h, emptyOpts, emptyParams))
    } else {
      emptyContent = getFuncText($xeTable.emptyText) || getI18n('vxe.table.emptyText')
    }
  }
  return emptyContent
}

const renderDragTipContents = (h: CreateElement, $xeTable: VxeTableConstructor & VxeTablePrivateMethods) => {
  const props = $xeTable
  const reactData = $xeTable as unknown as TableReactData
  const internalData = $xeTable as unknown as TableInternalData
  const crossTableDragRowInfo = getCrossTableDragRowInfo($xeTable)

  const { dragConfig } = props
  const { dragRowId, dragColId, dragTipText } = reactData
  const { dragRowlObj, dragColObj } = internalData
  const columnDragOpts = $xeTable.computeColumnDragOpts
  const rowDragOpts = $xeTable.computeRowDragOpts
  const rowDragSlots = rowDragOpts.slots || {}
  const rTipSlot = rowDragSlots.tip || (dragConfig && dragConfig.slots ? dragConfig.slots.rowTip : null)
  const columnDragSlots = columnDragOpts.slots || {}
  const cTipSlot = columnDragSlots.tip
  const dRow = (dragRowId ? dragRowlObj : null) || (rowDragOpts.isCrossTableDrag ? crossTableDragRowInfo.row : null)

  if (dRow && rTipSlot) {
    return $xeTable.callSlot(rTipSlot, { row: dRow }, h)
  }
  if (dragColId && dragColObj && cTipSlot) {
    return $xeTable.callSlot(cTipSlot, { column: dragColObj }, h)
  }
  return [h('span', dragTipText)]
}

const renderDragTip = (h: CreateElement, $xeTable: VxeTableConstructor & VxeTablePrivateMethods) => {
  const slots = $xeTable.$scopedSlots
  const reactData = $xeTable as unknown as TableReactData
  const internalData = $xeTable as unknown as TableInternalData
  const crossTableDragRowInfo = getCrossTableDragRowInfo($xeTable)

  const { dragRowId, dragColId, dragTipText } = reactData
  const { dragRowlObj, dragColObj } = internalData
  const rowOpts = $xeTable.computeRowOpts
  const columnOpts = $xeTable.computeColumnOpts
  const rowDragOpts = $xeTable.computeRowDragOpts
  const columnDragOpts = $xeTable.computeColumnDragOpts

  if (rowOpts.drag || columnOpts.drag) {
    const dRow = (dragRowId ? dragRowlObj : null) || (rowDragOpts.isCrossTableDrag ? crossTableDragRowInfo.row : null)
    const isRowDrag = dRow && rowDragOpts.showDragTip
    const isColDrag = (dragColId ? dragColObj : null) && columnDragOpts.showDragTip
    const rowDragTipSlot = slots.rowDragTip || slots['row-drag-tip']
    const columnDragTipSlot = slots.columnDragTip || slots['column-drag-tip']

    let custonDragTipVNs: VNode[] | undefined
    if (isRowDrag && rowDragTipSlot) {
      custonDragTipVNs = rowDragTipSlot({ row: dRow, tipContent: dragTipText })
    } else if (isColDrag && columnDragTipSlot) {
      custonDragTipVNs = columnDragTipSlot({ column: dragColObj, tipContent: dragTipText })
    }

    return h('div', {
      class: 'vxe-table--drag-wrapper'
    }, [
      h('div', {
        ref: 'refDragRowLineElem',
        class: ['vxe-table--drag-row-line', {
          'is--guides': rowDragOpts.showGuidesStatus
        }]
      }),
      h('div', {
        ref: 'refDragColLineElem',
        class: ['vxe-table--drag-col-line', {
          'is--guides': columnDragOpts.showGuidesStatus
        }]
      }),
      isRowDrag || isColDrag
        ? h('div', {
          ref: 'refDragTipElem',
          class: 'vxe-table--drag-sort-tip'
        },
        [
          h('div', {
            class: 'vxe-table--drag-sort-tip-wrapper'
          }, custonDragTipVNs || [
            h('div', {
              class: 'vxe-table--drag-sort-tip-status'
            }, [
              h('span', {
                class: ['vxe-table--drag-sort-tip-normal-status', dRow ? getIcon().TABLE_DRAG_STATUS_ROW : getIcon().TABLE_DRAG_STATUS_COLUMN]
              }),
              h('span', {
                class: ['vxe-table--drag-sort-tip-sub-status', getIcon().TABLE_DRAG_STATUS_SUB_ROW]
              }),
              h('span', {
                class: ['vxe-table--drag-sort-tip-disabled-status', getIcon().TABLE_DRAG_DISABLED]
              })
            ]),
            h('div', {
              class: 'vxe-table--drag-sort-tip-content'
            }, renderDragTipContents(h, $xeTable))
          ])
        ])
        : renderEmptyElement($xeTable)
    ])
  }
  return renderEmptyElement($xeTable)
}

function handleUpdateResize($xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  const el = $xeTable.$refs.refElem as HTMLDivElement
  if (el && el.clientWidth && el.clientHeight) {
    $xeTable.recalculate()
  }
}

function renderRowExpandedVNs(h: CreateElement, $xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  const props = $xeTable
  const reactData = $xeTable as unknown as TableReactData
  const internalData = $xeTable as unknown as TableInternalData
  const $xeGrid = $xeTable.$xeGrid
  const $xeGantt = $xeTable.$xeGantt

  const { treeConfig } = props
  const { expandColumn, isRowGroupStatus } = reactData
  const tableRowExpandedList: any[] = ($xeTable as any).computeTableRowExpandedList
  const expandOpts = $xeTable.computeExpandOpts
  const { mode } = expandOpts
  if (mode !== 'fixed') {
    return renderEmptyElement($xeTable)
  }
  const expandVNs = [
    h('div', {
      key: 'repY',
      ref: 'refRowExpandYSpaceElem'
    })
  ]

  if (expandColumn) {
    const { handleGetRowId } = createHandleGetRowId($xeTable)
    tableRowExpandedList.forEach((row) => {
      const expandOpts = $xeTable.computeExpandOpts
      const { height: expandHeight, padding } = expandOpts
      const { fullAllDataRowIdData, fullColumnIdData } = internalData
      const treeOpts = $xeTable.computeTreeOpts
      const { transform, seqMode } = treeOpts
      const cellStyle: Record<string, string> = {}
      const rowid = handleGetRowId(row)
      const rowRest = fullAllDataRowIdData.get(rowid)
      const colid = expandColumn.id
      const colRest = fullColumnIdData.get(colid) || ({} as VxeTableDefines.ColumnCacheItem)
      let rowLevel = 0
      let seq: string | number = -1
      let _rowIndex = -1
      let rowIndex = -1
      let $rowIndex = -1
      if (rowRest) {
        rowIndex = rowRest.index
        $rowIndex = rowRest.$index
        _rowIndex = rowRest._index
        rowLevel = rowRest.level
        seq = rowRest.seq
        if (isRowGroupStatus || (treeConfig && transform && seqMode === 'increasing')) {
          seq = rowRest._index + 1
        } else if (treeConfig && seqMode === 'fixed') {
          seq = rowRest._tIndex + 1
        }
      }
      if (expandHeight) {
        cellStyle.height = `${expandHeight}px`
      }
      if (isRowGroupStatus || treeConfig) {
        cellStyle.paddingLeft = `calc(${rowLevel} * var(--vxe-ui-table-expand-tree-node-indent) + 30px)`
      }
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
        column: expandColumn,
        columnIndex,
        $columnIndex,
        _columnIndex,
        fixed: '',
        source: 'table',
        type: 'body',
        level: rowLevel,
        rowid,
        row,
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
      expandVNs.push(
        h(
          'div',
          {
            key: rowid,
            class: [
              'vxe-body--row-expanded-cell',
              {
                'is--padding': padding,
                'is--ellipsis': expandHeight
              }
            ],
            attrs: {
              rowid
            },
            style: cellStyle
          },
          [
            h(
              'div',
              {
                class: 'vxe-body--row-expanded-content'
              },
              expandColumn.renderData(h, expandParams)
            )
          ]
        )
      )
    })
  }

  return h(
    'div',
    {
      ref: 'refRowExpandElem',
      class: 'vxe-table--row-expanded-wrapper'
    },
    expandVNs
  )
}

function renderScrollX(h: CreateElement, $xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  return h(
    'div',
    {
      key: 'vsx',
      ref: 'refScrollXVirtualElem',
      class: 'vxe-table--scroll-x-virtual'
    },
    [
      h('div', {
        ref: 'refScrollXLeftCornerElem',
        class: 'vxe-table--scroll-x-left-corner'
      }),
      h(
        'div',
        {
          ref: 'refScrollXWrapperElem',
          class: 'vxe-table--scroll-x-wrapper'
        },
        [
          h(
            'div',
            {
              ref: 'refScrollXHandleElem',
              class: 'vxe-table--scroll-x-handle',
              on: {
                scroll: $xeTable.triggerVirtualScrollXEvent
              }
            },
            [
              h('div', {
                ref: 'refScrollXSpaceElem',
                class: 'vxe-table--scroll-x-space'
              })
            ]
          ),
          h('div', {
            class: 'vxe-table--scroll-x-handle-appearance'
          })
        ]
      ),
      h('div', {
        ref: 'refScrollXRightCornerElem',
        class: 'vxe-table--scroll-x-right-corner'
      })
    ]
  )
}

function renderScrollY(h: CreateElement, $xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  return h(
    'div',
    {
      key: 'vsy',
      ref: 'refScrollYVirtualElem',
      class: 'vxe-table--scroll-y-virtual'
    },
    [
      h('div', {
        ref: 'refScrollYTopCornerElem',
        class: 'vxe-table--scroll-y-top-corner'
      }),
      h(
        'div',
        {
          ref: 'refScrollYWrapperElem',
          class: 'vxe-table--scroll-y-wrapper'
        },
        [
          h(
            'div',
            {
              ref: 'refScrollYHandleElem',
              class: 'vxe-table--scroll-y-handle',
              on: {
                scroll: $xeTable.triggerVirtualScrollYEvent
              }
            },
            [
              h('div', {
                ref: 'refScrollYSpaceElem',
                class: 'vxe-table--scroll-y-space'
              })
            ]
          )
        ]
      ),
      h('div', {
        ref: 'refScrollYBottomCornerElem',
        class: 'vxe-table--scroll-y-bottom-corner'
      })
    ]
  )
}

function renderViewport(h: CreateElement, $xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  const props = $xeTable
  const reactData = $xeTable as unknown as TableReactData

  const { showHeader, showFooter } = props
  const { overflowX, tableData, tableColumn, tableGroupColumn, footerTableData, columnStore } = reactData
  const scrollbarOpts = $xeTable.computeScrollbarOpts
  const scrollbarXOpts = $xeTable.computeScrollbarXOpts
  const scrollbarYOpts = $xeTable.computeScrollbarYOpts
  const scrollXVisible = $xeTable.computeScrollXVisible
  const scrollYVisible = $xeTable.computeScrollYVisible
  const { overscrollBehavior: overscrollXBehavior } = scrollbarXOpts
  const { overscrollBehavior: overscrollYBehavior } = scrollbarYOpts
  const { leftList, rightList } = columnStore
  const osXBehavior = XEUtils.eqNull(overscrollXBehavior) ? scrollbarOpts.overscrollBehavior : overscrollXBehavior
  const osYBehavior = XEUtils.eqNull(overscrollYBehavior) ? scrollbarOpts.overscrollBehavior : overscrollYBehavior

  return h(
    'div',
    {
      key: 'tvw',
      ref: 'refTableViewportElem',
      class: [
        'vxe-table--viewport-wrapper',
        {
          [`x-ob--${osXBehavior}`]: osXBehavior,
          [`y-ob--${osYBehavior}`]: osYBehavior
        }
      ]
    },
    [
      h(
        'div',
        {
          class: ['vxe-table--main-wrapper', `sx--${scrollXVisible === false || scrollXVisible === 'hidden' ? 'hidden' : 'visible'}`, `sy--${scrollYVisible === false || scrollYVisible === 'hidden' ? 'hidden' : 'visible'}`]
        },
        [
          /**
           * 表头
           */
          showHeader
            ? h(TableHeaderComponent, {
              ref: 'refTableHeader',
              props: {
                tableData,
                tableColumn,
                tableGroupColumn
              }
            })
            : renderEmptyElement($xeTable),
          /**
           * 表体
           */
          h(TableBodyComponent, {
            ref: 'refTableBody',
            props: {
              tableData,
              tableColumn
            }
          }),
          /**
           * 表尾
           */
          showFooter
            ? h(TableFooterComponent, {
              ref: 'refTableFooter',
              props: {
                footerTableData,
                tableColumn
              }
            })
            : renderEmptyElement($xeTable)
        ]
      ),
      h(
        'div',
        {
          class: 'vxe-table--fixed-wrapper'
        },
        [leftList && leftList.length && overflowX ? renderViewFixed(h, $xeTable, 'left') : renderEmptyElement($xeTable), rightList && rightList.length && overflowX ? renderViewFixed(h, $xeTable, 'right') : renderEmptyElement($xeTable)]
      ),
      renderRowExpandedVNs(h, $xeTable)
    ]
  )
}

function renderNativeBody(h: CreateElement, $xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  const scrollbarYToLeft = $xeTable.computeScrollbarYToLeft
  return h(
    'div',
    {
      key: 'lnb',
      class: 'vxe-table--layout-wrapper'
    },
    scrollbarYToLeft ? [renderScrollY(h, $xeTable), renderViewport(h, $xeTable)] : [renderViewport(h, $xeTable), renderScrollY(h, $xeTable)]
  )
}

function renderVirtualBody(h: CreateElement, $xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  const reactData = $xeTable as unknown as TableReactData
  const internalData = $xeTable as unknown as TableInternalData
  const $xeGantt = $xeTable.$xeGantt
  const $xeGanttView = internalData.xeGanttView

  const { xThumbWidth, yThumbHeight } = reactData
  const isVScrollbar = $xeTable.computeIsVScrollbar
  const scrollbarOpts = $xeTable.computeScrollbarOpts
  const scrollXAutoHide = $xeTable.computeScrollXAutoHide
  const scrollYAutoHide = $xeTable.computeScrollYAutoHide
  const scrollXVisible = $xeTable.computeScrollXVisible
  const scrollYVisible = $xeTable.computeScrollYVisible
  const scrollbarXToTop = $xeTable.computeScrollbarXToTop
  const scrollbarYToLeft = $xeTable.computeScrollbarYToLeft
  const scrollbarWrapperClss = $xeTable.computeScrollbarWrapperClss
  const hideXScroll = scrollXVisible === false || scrollXVisible === 'hidden'
  const hideYScroll = scrollYVisible === false || scrollYVisible === 'hidden'

  return h(
    'div',
    {
      key: 'lvb',
      class: [
        'vxe-table--layout-wrapper',
        `sx-pos--${scrollbarXToTop ? 'top' : 'bottom'}`,
        `sy-pos--${scrollbarYToLeft ? 'left' : 'right'}`,
        {
          'is--virtual-scrollbar': isVScrollbar,
          'ov-padding': isVScrollbar && scrollbarOpts.padding,
          'ov-x--auto-hide': isVScrollbar && scrollXAutoHide,
          'ov-y--auto-hide': isVScrollbar && scrollYAutoHide,
          'overflow-y': yThumbHeight,
          'overflow-x': xThumbWidth
        }
      ]
    },
    [
      renderViewport(h, $xeTable),
      h(
        'div',
        {
          class: scrollbarWrapperClss
        },
        [
          hideXScroll
            ? renderEmptyElement($xeTable)
            : h(
              'div',
              {
                ref: 'refTrackXElem',
                class: 'vxe-scrollbar--track-x',
                on: {
                  click: $xeTable.clickTrackXEvent
                }
              },
              [
                h('div', {
                  ref: 'refThumbXElem',
                  class: 'vxe-scrollbar--thumb-x',
                  on: {
                    pointerdown: $xeTable.pointerdownThumbXEvent,
                    pointermove: $xeTable.pointermoveThumbXEvent,
                    pointerup: $xeTable.cleatPointerThumbEvent,
                    pointercancel: $xeTable.cleatPointerThumbEvent,
                    lostpointercapture: $xeTable.cleatPointerThumbEvent
                  }
                })
              ]
            ),
          hideYScroll || ($xeGantt && $xeGanttView && $xeGantt.reactData.showRightView && !scrollbarYToLeft)
            ? renderEmptyElement($xeTable)
            : h(
              'div',
              {
                ref: 'refTrackYElem',
                class: 'vxe-scrollbar--track-y',
                on: {
                  click: $xeTable.clickTrackYEvent
                }
              },
              [
                h('div', {
                  ref: 'refThumbYElem',
                  class: 'vxe-scrollbar--thumb-y',
                  on: {
                    pointerdown: $xeTable.pointerdownThumbYEvent,
                    pointermove: $xeTable.pointermoveThumbYEvent,
                    pointerup: $xeTable.cleatPointerThumbEvent,
                    pointercancel: $xeTable.cleatPointerThumbEvent,
                    lostpointercapture: $xeTable.cleatPointerThumbEvent
                  }
                })
              ]
            )
        ]
      )
    ]
  )
}

export default {
  name: 'VxeTable',
  mixins: [globalMixins.sizeMixin, globalMixins.vScrollbarMixin, globalMixins.initVScrollbarMixin, filterMixin, menuMixin, editMixin, exportMixin, keyboardMixin, validatorMixin, customMixin],
  props: tableComponenProps,
  provide() {
    const $xeTable = this
    return {
      $xeTable,
      xecolgroup: null
    }
  },
  inject: {
    $xeModal: {
      default: null
    },
    $xeTabs: {
      default: null
    },
    $xeParentTable: {
      from: '$xeTable',
      default: null
    },
    $xeGrid: {
      default: null
    },
    $xeGantt: {
      default: null
    }
  },
  data() {
    const xID = XEUtils.uniqueId()

    const reactData = createReactData()

    return {
      xID,

      // 兼容历史版本
      ...reactData,

      // 私有属性
      reScrollFlag: 0,
      reLayoutFlag: 0,
      footFlag: 0,
      kfFlag: 0,
      layoutReFlag: 0,
      lineFlag: 0,
      mergeFooteCellFlag: 0,
      crossTableDragRowInfo: crossTableDragRowGlobal,
      scrollDefaultConf: Object.assign({}, getConfig().scrollbar)
    }
  },
  computed: {
    ...({} as VxeUseSizeComputed &
      VxeUseVScrollbarComputed &
      VxeUseInitVScrollbarComputed & {
        $xeModal(): (VxeModalConstructor & VxeModalMethods) | null
        $xeTabs(): (VxeTabsConstructor & VxeTabsPrivateMethods) | null
      }),
    tableId() {
      return this.computeTableId
    },
    computeTableId() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable
      const $xeGrid = $xeTable.$xeGrid
      const $xeGantt = $xeTable.$xeGantt

      const { id } = props
      if (id) {
        if (XEUtils.isFunction(id)) {
          return `${id({ $table: $xeTable, $grid: $xeGrid, $gantt: $xeGantt }) || ''}`
        }
        return `${id}`
      }
      return ''
    },
    computeRowField() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      const rowOpts = $xeTable.computeRowOpts
      return `${props.rowId || rowOpts.keyField || '_X_ROW_KEY'}`
    },
    validOpts() {
      return this.computeValidOpts
    },
    computeValidOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      const opts = Object.assign({}, getConfig().table.validConfig, props.validConfig)
      // 兼容老版本
      if (XEUtils.isBoolean(opts.showMessage)) {
        opts.showErrorMessage = opts.showMessage
      }
      return opts
    },
    sXOpts() {
      return this.computeVirtualXOpts
    },
    computeSXOpts() {
      return this.computeVirtualXOpts
    },
    computeScrollXThreshold() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const virtualXOpts = $xeTable.computeVirtualXOpts
      const { threshold } = virtualXOpts
      if (threshold) {
        return XEUtils.toNumber(threshold)
      }
      return 0
    },
    sYOpts() {
      return this.computeVirtualYOpts
    },
    computeSYOpts() {
      return this.computeVirtualYOpts
    },
    computeVirtualXOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      const { virtualXConfig, scrollX } = props
      const globalVirtualXConfig = getConfig().table.virtualXConfig
      const globalScrollX = getConfig().table.scrollX
      if (virtualXConfig) {
        return Object.assign({}, globalVirtualXConfig, virtualXConfig) as VxeTablePropTypes.VirtualXConfig & { gt: number }
      }
      if (scrollX) {
        // 已废弃，保留兼容
        return Object.assign({}, globalScrollX, scrollX) as VxeTablePropTypes.VirtualXConfig & { gt: number }
      }
      if (globalVirtualXConfig) {
        return Object.assign({}, globalVirtualXConfig, virtualXConfig) as VxeTablePropTypes.VirtualXConfig & { gt: number }
      }
      // 已废弃，保留兼容
      return Object.assign({}, globalScrollX, scrollX) as VxeTablePropTypes.VirtualXConfig & { gt: number }
    },
    computeVirtualYOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      const { virtualYConfig, scrollY } = props
      const globalVirtualYConfig = getConfig().table.virtualYConfig
      const globalScrollY = getConfig().table.scrollY
      if (virtualYConfig) {
        return Object.assign({}, globalVirtualYConfig, virtualYConfig) as VxeTablePropTypes.VirtualYConfig & { gt: number }
      }
      if (scrollY) {
        // 已废弃，保留兼容
        return Object.assign({}, globalScrollY, scrollY) as VxeTablePropTypes.VirtualYConfig & { gt: number }
      }
      if (globalVirtualYConfig) {
        return Object.assign({}, globalVirtualYConfig, virtualYConfig) as VxeTablePropTypes.VirtualYConfig & { gt: number }
      }
      // 已废弃，保留兼容
      return Object.assign({}, globalScrollY, scrollY) as VxeTablePropTypes.VirtualYConfig & { gt: number }
    },
    computeScrollbarOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.scrollbarConfig, props.scrollbarConfig)
    },
    computeScrollbarXOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const scrollbarOpts = $xeTable.computeScrollbarOpts
      return scrollbarOpts.x ? Object.assign({}, scrollbarOpts.x, scrollbarOpts.xConfig) : scrollbarOpts.xConfig || {}
    },
    computeScrollbarYOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const scrollbarOpts = $xeTable.computeScrollbarOpts
      return scrollbarOpts.y ? Object.assign({}, scrollbarOpts.y, scrollbarOpts.yConfig) : scrollbarOpts.yConfig || {}
    },
    computeScrollXHeight() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const scrollDefaultConf = ($xeTable as any).scrollDefaultConf

      const scrollbarOpts = $xeTable.computeScrollbarOpts
      const scrollbarXOpts = $xeTable.computeScrollbarXOpts
      return XEUtils.toNumber(getDefaultConfig(getDefaultConfig(scrollbarXOpts.height, scrollbarOpts.height), scrollDefaultConf.height))
    },
    computeScrollYWidth() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const scrollDefaultConf = ($xeTable as any).scrollDefaultConf

      const scrollbarOpts = $xeTable.computeScrollbarOpts
      const scrollbarYOpts = $xeTable.computeScrollbarYOpts
      return XEUtils.toNumber(getDefaultConfig(getDefaultConfig(scrollbarYOpts.width, scrollbarOpts.width), scrollDefaultConf.width))
    },
    computeScrollXVisible() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const scrollbarOpts = $xeTable.computeScrollbarOpts
      const scrollbarXOpts = $xeTable.computeScrollbarXOpts
      return getDefaultConfig(scrollbarXOpts.visible, scrollbarOpts.visible)
    },
    computeScrollYVisible() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const scrollbarOpts = $xeTable.computeScrollbarOpts
      const scrollbarYOpts = $xeTable.computeScrollbarYOpts
      return getDefaultConfig(scrollbarYOpts.visible, scrollbarOpts.visible)
    },
    computeScrollXAutoHide() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const scrollDefaultConf = ($xeTable as any).scrollDefaultConf

      const scrollbarOpts = $xeTable.computeScrollbarOpts
      const scrollbarXOpts = $xeTable.computeScrollbarXOpts
      return getDefaultConfig(getDefaultConfig(scrollbarXOpts.autoHide, scrollbarOpts.autoHide), scrollDefaultConf.autoHide)
    },
    computeScrollYAutoHide() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const scrollDefaultConf = ($xeTable as any).scrollDefaultConf

      const scrollbarOpts = $xeTable.computeScrollbarOpts
      const scrollbarYOpts = $xeTable.computeScrollbarYOpts
      return getDefaultConfig(getDefaultConfig(scrollbarYOpts.autoHide, scrollbarOpts.autoHide), scrollDefaultConf.autoHide)
    },
    computeScrollbarXToTop() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const scrollbarXOpts = $xeTable.computeScrollbarXOpts
      return scrollbarXOpts.position === 'top'
    },
    computeScrollbarYToLeft() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const scrollbarYOpts = $xeTable.computeScrollbarYOpts
      return scrollbarYOpts.position === 'left'
    },
    computeScrollbarWrapperClss() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData

      const { yThumbHeight, xThumbWidth } = reactData
      const scrollbarOpts = $xeTable.computeScrollbarOpts
      const scrollbarXToTop = $xeTable.computeScrollbarXToTop
      const scrollbarYToLeft = $xeTable.computeScrollbarYToLeft
      const scrollXVisible = $xeTable.computeScrollXVisible
      const scrollYVisible = $xeTable.computeScrollYVisible
      return domUtils.buildClass(
        [
          'vxe-scrollbar is--virtual',
          scrollbarOpts.fluentOverlay ? 'is--fluent-overlay' : 'is--default-mode',
          `ov-x--${scrollXVisible === false ? 'hidden' : 'visible'}`,
          `ov-y--${scrollYVisible === false ? 'hidden' : 'visible'}`,
          `sx-pos--${scrollbarXToTop ? 'top' : 'bottom'}`,
          `sy-pos--${scrollbarYToLeft ? 'left' : 'right'}`
        ],
        {
          'overflow-y': yThumbHeight,
          'overflow-x': xThumbWidth
        }
      )
    },
    computeScrollYThreshold() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const virtualYOpts = $xeTable.computeVirtualYOpts
      const { threshold } = virtualYOpts
      if (threshold) {
        return XEUtils.toNumber(threshold)
      }
      return 0
    },
    rowHeightMaps() {
      return this.computeRowHeightMaps
    },
    computeRowHeightMaps() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData

      return reactData.rowHeightStore
    },
    computeDefaultRowHeight() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const vSize = $xeTable.computeSize
      const rowHeightMaps = $xeTable.computeRowHeightMaps
      return rowHeightMaps[vSize || 'default'] || 18
    },
    columnOpts() {
      return this.computeColumnOpts
    },
    computeColumnOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.columnConfig, props.columnConfig)
    },
    computeCurrentColumnOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.currentColumnConfig, props.currentColumnConfig)
    },
    computeCellOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      const cellOpts = Object.assign({}, getConfig().table.cellConfig, props.cellConfig)
      if (cellOpts.height) {
        cellOpts.height = XEUtils.toNumber(cellOpts.height)
      }
      return cellOpts
    },
    computeCellHeitht() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const cellOpts = $xeTable.computeCellOpts
      return cellOpts.height
    },
    computeHeaderCellOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const $xeGantt = $xeTable.$xeGantt
      const props = $xeTable

      const headerCellOpts = Object.assign({}, getConfig().table.headerCellConfig, props.headerCellConfig)
      const defaultRowHeight = $xeTable.computeDefaultRowHeight
      const cellOpts = $xeTable.computeCellOpts
      let headCellHeight = XEUtils.toNumber(getCalcHeight(headerCellOpts.height || cellOpts.height))
      if ($xeGantt) {
        const taskViewScales = $xeGantt.computeTaskViewScales
        if (taskViewScales && taskViewScales.length > 2) {
          const ganttMinHeadCellHeight = (defaultRowHeight / 2) * taskViewScales.length
          headCellHeight = Math.max(ganttMinHeadCellHeight, headCellHeight)
        }
      }
      headerCellOpts.height = headCellHeight
      return headerCellOpts
    },
    computeFooterCellOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      const footerCellOpts = Object.assign({}, getConfig().table.footerCellConfig, props.footerCellConfig)
      const cellOpts = $xeTable.computeCellOpts
      footerCellOpts.height = XEUtils.toNumber(getCalcHeight(footerCellOpts.height || cellOpts.height))
      return footerCellOpts
    },
    rowOpts() {
      return this.computeRowOpts
    },
    computeRowOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.rowConfig, props.rowConfig)
    },
    computeAggregateOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.aggregateConfig || getConfig().table.rowGroupConfig, props.aggregateConfig || props.rowGroupConfig)
    },
    computeAggregateMode() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const aggregateOpts = $xeTable.computeAggregateOpts
      return aggregateOpts.mode
    },
    computeAggregateAccuracyOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.aggregateAccuracyConfig, props.aggregateAccuracyConfig)
    },
    computeRowGroupOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      return $xeTable.computeAggregateOpts
    },
    computeCurrentRowOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.currentRowConfig, props.currentRowConfig)
    },
    computeRowDragOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.rowDragConfig, props.rowDragConfig)
    },
    computeColumnDragOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.columnDragConfig, props.columnDragConfig)
    },
    resizeOpts() {
      return this.computeResizeOpts
    },
    computeResizeOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.resizeConfig, props.resizeConfig)
    },
    resizableOpts() {
      return this.computeResizableOpts
    },
    computeResizableOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.resizableConfig, props.resizableConfig)
    },
    seqOpts() {
      return this.computeSeqOpts
    },
    computeSeqOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({ startIndex: 0 }, getConfig().table.seqConfig, props.seqConfig)
    },
    radioOpts() {
      return this.computeRadioOpts
    },
    computeRadioOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.radioConfig, props.radioConfig)
    },
    checkboxOpts() {
      return this.computeCheckboxOpts
    },
    computeCheckboxOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.checkboxConfig, props.checkboxConfig)
    },
    tooltipOpts() {
      return this.computeTooltipOpts
    },
    computeTooltipOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      const isVScrollbar = $xeTable.computeIsVScrollbar
      return Object.assign({ useScrollbar: isVScrollbar }, getConfig().tooltip, getConfig().table.tooltipConfig, props.tooltipConfig)
    },
    tipConfig() {
      return { ...this.tooltipOpts }
    },
    computeHeaderTooltipOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      const tooltipOpts = $xeTable.computeTooltipOpts
      return Object.assign({}, getConfig().tooltip, {
        enterable: tooltipOpts.enterable,
        defaultPlacement: tooltipOpts.defaultPlacement
      }, getConfig().table.headerTooltipConfig, props.headerTooltipConfig)
    },
    computeFooterTooltipOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      const tooltipOpts = $xeTable.computeTooltipOpts
      return Object.assign({}, getConfig().tooltip, {
        enterable: tooltipOpts.enterable,
        defaultPlacement: tooltipOpts.defaultPlacement
      }, getConfig().table.footerTooltipConfig, props.footerTooltipConfig)
    },
    computeTableTipConfig() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData

      const { tooltipStore } = reactData
      const tooltipOpts = $xeTable.computeTooltipOpts
      return Object.assign({}, tooltipOpts, tooltipStore.currOpts)
    },
    computeValidTipConfig() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const tooltipOpts = $xeTable.computeTooltipOpts
      return Object.assign({}, tooltipOpts)
    },
    validTipOpts() {
      return Object.assign({ isArrow: false }, this.tooltipOpts)
    },
    editOpts() {
      return this.computeEditOpts
    },
    computeEditOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.editConfig, props.editConfig)
    },
    computeEditDirtyOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.editDirtyConfig, props.editDirtyConfig)
    },
    sortOpts() {
      return this.computeSortOpts
    },
    computeSortOpts() {
      return Object.assign({ orders: ['asc', 'desc', null] }, getConfig().table.sortConfig, this.sortConfig)
    },
    filterOpts() {
      return this.computeFilterOpts
    },
    computeFilterOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      const isVScrollbar = $xeTable.computeIsVScrollbar
      return Object.assign({ useScrollbar: isVScrollbar }, getConfig().table.filterConfig, props.filterConfig)
    },
    computeFloatingFilterOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.floatingFilterConfig, props.floatingFilterConfig)
    },
    mouseOpts() {
      return this.computeMouseOpts
    },
    computeMouseOpts() {
      return Object.assign({}, getConfig().table.mouseConfig, this.mouseConfig)
    },
    areaOpts() {
      return this.computeAreaOpts
    },
    computeAreaOpts() {
      return Object.assign({}, getConfig().table.areaConfig, this.areaConfig)
    },
    keyboardOpts() {
      return this.computeKeyboardOpts
    },
    computeKeyboardOpts() {
      return Object.assign({}, getConfig().table.keyboardConfig, this.keyboardConfig)
    },
    clipOpts() {
      return this.computeClipOpts
    },
    computeClipOpts() {
      return Object.assign({}, getConfig().table.clipConfig, this.clipConfig)
    },
    fnrOpts() {
      return this.computeFnrOpts
    },
    computeFNROpts() {
      return this.computeFnrOpts
    },
    computeFnrOpts() {
      return Object.assign({}, getConfig().table.fnrConfig, this.fnrConfig)
    },
    headerCtxMenu() {
      return this.computeHeaderMenu
    },
    computeHeaderMenu() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const menuOpts = $xeTable.computeMenuOpts
      const headerOpts = menuOpts.header
      return headerOpts && headerOpts.options ? headerOpts.options : []
    },
    bodyCtxMenu() {
      return this.computeBodyMenu
    },
    computeBodyMenu() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const menuOpts = $xeTable.computeMenuOpts
      const bodyOpts = menuOpts.body
      return bodyOpts && bodyOpts.options ? bodyOpts.options : []
    },
    footerCtxMenu() {
      return this.computeFooterMenu
    },
    computeFooterMenu() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const menuOpts = $xeTable.computeMenuOpts
      const footerOpts = menuOpts.footer
      return footerOpts && footerOpts.options ? footerOpts.options : []
    },
    isCtxMenu() {
      return this.computeIsContentMenu
    },
    computeIsMenu() {
      return this.computeIsContentMenu
    },
    computeIsContentMenu() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      const menuOpts = $xeTable.computeMenuOpts
      const headerMenu = $xeTable.computeHeaderMenu
      const bodyMenu = $xeTable.computeBodyMenu
      const footerMenu = $xeTable.computeFooterMenu
      return !!(((props as any).contextMenu || props.menuConfig) && isEnableConf(menuOpts) && (headerMenu.length || bodyMenu.length || footerMenu.length))
    },
    ctxMenuList() {
      return this.computeMenuList
    },
    computeMenuList() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData

      const { ctxMenuStore } = reactData
      const rest: any[] = []
      ctxMenuStore.list.forEach((list) => {
        list.forEach((item) => {
          rest.push(item)
        })
      })
      return rest
    },
    ctxMenuOpts() {
      return this.computeMenuOpts
    },
    computeMenuOpts() {
      return Object.assign({}, getConfig().table.menuConfig, this.contextMenu, this.menuConfig)
    },
    computeLeftFixedWidth() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData

      const { columnStore } = reactData
      const { leftList } = columnStore
      let leftWidth = 0
      for (let i = 0; i < leftList.length; i++) {
        const column = leftList[i]
        leftWidth += column.renderWidth
      }
      return leftWidth
    },
    computeRightFixedWidth() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData

      const { columnStore } = reactData
      const { rightList } = columnStore
      let leftWidth = 0
      for (let i = 0; i < rightList.length; i++) {
        const column = rightList[i]
        leftWidth += column.renderWidth
      }
      return leftWidth
    },
    computeBodyMergeCoverFixed() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData
      const internalData = $xeTable as unknown as TableInternalData

      const { columnStore, mergeBodyFlag } = reactData
      const { mergeBodyList, visibleColumn } = internalData
      const { leftList, rightList } = columnStore
      const rscIndex = visibleColumn.length - rightList.length
      if (mergeBodyFlag && (leftList.length || rightList.length)) {
        const lecIndex = leftList.length
        for (let i = 0; i < mergeBodyList.length; i++) {
          const { col, colspan } = mergeBodyList[i]
          if (col < lecIndex && col + colspan > lecIndex) {
            return true
          } else if (col < rscIndex && col + colspan > rscIndex) {
            return true
          }
        }
      }
      return false
    },
    computeIsHeaderRenderOptimize() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable
      const reactData = $xeTable as unknown as TableReactData

      const { spanMethod, footerSpanMethod, showHeaderOverflow: allColumnHeaderOverflow } = props
      const { isGroup, scrollXLoad } = reactData
      let isOptimizeMode = false
      if (isGroup) {
        // 分组表头
      } else {
        // 如果是使用优化模式
        if (scrollXLoad && allColumnHeaderOverflow) {
          if (spanMethod || footerSpanMethod) {
            // 如果不支持优化模式
          } else {
            isOptimizeMode = true
          }
        }
      }
      return isOptimizeMode
    },
    computeIsBodyRenderOptimize() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable
      const reactData = $xeTable as unknown as TableReactData

      const { spanMethod, footerSpanMethod } = props
      const { scrollXLoad, scrollYLoad, isAllOverflow, expandColumn } = reactData
      const bodyMergeCoverFixed = $xeTable.computeBodyMergeCoverFixed
      const expandOpts = $xeTable.computeExpandOpts
      let isOptimizeMode = false
      // 如果是使用优化模式
      if (scrollXLoad || scrollYLoad || isAllOverflow) {
        // 如果是展开行，内联模式，不支持优化
        // 如果是方法合并，不支持优化
        // 如果固定列且配置式合并，不支持优化
        if ((expandColumn && expandOpts.mode !== 'fixed') || bodyMergeCoverFixed || spanMethod || footerSpanMethod) {
          // 如果不支持优化模式
        } else {
          isOptimizeMode = true
        }
      }
      return isOptimizeMode
    },
    computeIsFooterRenderOptimize() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable
      const reactData = $xeTable as unknown as TableReactData

      const { spanMethod, footerSpanMethod, showFooterOverflow: allColumnFooterOverflow } = props
      const { scrollXLoad } = reactData
      let isOptimizeMode = false
      // 如果是使用优化模式
      if (scrollXLoad && allColumnFooterOverflow) {
        if (spanMethod || footerSpanMethod) {
          // 如果不支持优化模式
        } else {
          isOptimizeMode = true
        }
      }
      return isOptimizeMode
    },
    exportOpts() {
      return this.computeExportOpts
    },
    computeExportOpts() {
      return Object.assign({}, getConfig().table.exportConfig, this.exportConfig)
    },
    importOpts() {
      return this.computeImportOpts
    },
    computeImportOpts() {
      return Object.assign({}, getConfig().table.importConfig, this.importConfig)
    },
    printOpts() {
      return this.computePrintOpts
    },
    computePrintOpts() {
      return Object.assign({}, getConfig().table.printConfig, this.printConfig)
    },
    expandOpts() {
      return this.computeExpandOpts
    },
    computeExpandOpts() {
      return Object.assign({}, getConfig().table.expandConfig, this.expandConfig)
    },
    treeOpts() {
      return this.computeTreeOpts
    },
    computeTreeOpts() {
      return Object.assign({}, getConfig().table.treeConfig, this.treeConfig)
    },
    computeShowTreeLine() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const treeOpts = $xeTable.computeTreeOpts
      return getDefaultConfig(treeOpts.showLine, treeOpts.line)
    },
    computeShowTreeRootLine() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const treeOpts = $xeTable.computeTreeOpts
      return treeOpts.showRootLine
    },
    emptyOpts() {
      return this.computeEmptyOpts
    },
    computeEmptyOpts() {
      return Object.assign({}, getConfig().table.emptyRender, this.emptyRender)
    },
    loadingOpts() {
      return this.computeLoadingOpts
    },
    computeLoadingOpts() {
      return Object.assign({}, getConfig().table.loadingConfig, this.loadingConfig)
    },
    computeCellOffsetWidth() {
      return this.border ? Math.max(2, Math.ceil(this.scrollbarWidth / this.tableColumn.length)) : 1
    },
    customOpts() {
      return this.computeCustomOpts
    },
    computeCustomOpts() {
      return Object.assign({}, getConfig().table.customConfig, this.customConfig)
    },
    computeTableStyle() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const barWidth = $xeTable.computeScrollYWidth
      const barHeight = $xeTable.computeScrollXHeight
      const treeOpts = $xeTable.computeTreeOpts
      const { indent: treeIndent, lineWidth, lineColor } = treeOpts
      const expandOpts = $xeTable.computeExpandOpts
      const { indent: edIndent } = expandOpts
      const aggregateOpts = $xeTable.computeAggregateOpts
      const { indent: rgIndent } = aggregateOpts
      const stys: VxeComponentStyleType = {}
      if (barWidth || barHeight) {
        stys['--vxe-ui-table-view-scrollbar-width'] = toCssUnit(barWidth || barHeight)
        stys['--vxe-ui-scrollbar-y-width'] = toCssUnit(barWidth || barHeight)
        stys['--vxe-ui-table-view-scrollbar-height'] = toCssUnit(barHeight || barWidth)
        stys['--vxe-ui-scrollbar-x-height'] = toCssUnit(barHeight || barWidth)
      }
      if (edIndent) {
        stys['--vxe-ui-table-expand-tree-node-indent'] = toCssUnit(edIndent)
      }
      if (rgIndent) {
        stys['--vxe-ui-table-row-group-tree-node-indent'] = toCssUnit(rgIndent)
      }
      if (treeIndent) {
        stys['--vxe-ui-table-tree-node-indent'] = toCssUnit(treeIndent)
      }
      if (lineWidth) {
        stys['--vxe-ui-table-tree-node-line-width'] = toCssUnit(lineWidth)
      }
      if (lineColor) {
        stys['--vxe-ui-table-tree-node-line-color'] = toCssUnit(lineColor)
      }
      return stys
    },
    computeTableRowExpandedList() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData
      const internalData = $xeTable as unknown as TableInternalData

      const { tableData, rowExpandedFlag, expandColumn, rowGroupExpandedFlag, treeExpandedFlag } = reactData
      const { visibleDataRowIdData, rowExpandedMaps } = internalData
      const expandList: any[] = []
      if (tableData.length && expandColumn && rowExpandedFlag && rowGroupExpandedFlag && treeExpandedFlag) {
        rowExpandedMaps.forEach((row, rowid) => {
          if (visibleDataRowIdData.get(rowid)) {
            expandList.push(row)
          }
        })
      }
      return expandList
    },
    computeAutoWidthColumnList() {
      const { tableColumn, visibleColumn } = this
      return tableColumn.length || visibleColumn.length ? visibleColumn.filter((column: any) => column.width === 'auto' || column.minWidth === 'auto') : []
    },
    computeFixedColumnSize() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData
      const internalData = $xeTable as unknown as TableInternalData

      const { tableColumn } = reactData
      const { collectColumn } = internalData
      let fixedSize = 0
      // 只判断第一层
      if (tableColumn.length && collectColumn.length) {
        collectColumn.forEach((column: any) => {
          if (column.renderFixed) {
            fixedSize++
          }
        })
      }
      return fixedSize
    },
    fixedColumnSize() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      return $xeTable.computeFixedColumnSize
    },
    computeIsMaxFixedColumn() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const fixedColumnSize = $xeTable.computeFixedColumnSize
      const columnOpts = $xeTable.columnOpts
      const { maxFixedSize } = columnOpts
      if (maxFixedSize) {
        return fixedColumnSize >= maxFixedSize
      }
      return false
    },
    computeKeepFields() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData
      const internalData = $xeTable as unknown as TableInternalData

      const { tableFullColumn } = internalData
      const { updateColFlag } = reactData
      const editDirtyOpts = $xeTable.computeEditDirtyOpts
      const { extraFields, includeFields, excludeFields } = editDirtyOpts
      const kpFields: string[] = []
      if (updateColFlag) {
        // 优先级 excludeFields > (includeFields || extraFields)
        const excludeFdMaps: Record<string, number> = {}
        if (excludeFields && excludeFields.length) {
          excludeFields.forEach((field) => {
            excludeFdMaps[field] = 1
          })
        }
        if (includeFields && includeFields.length) {
          return excludeFields && excludeFields.length ? includeFields.filter((field) => !excludeFdMaps[field]) : includeFields
        }
        const addFdMaps: Record<string, number> = {}
        if (extraFields && extraFields.length) {
          extraFields.forEach((field) => {
            if (!addFdMaps[field]) {
              addFdMaps[field] = 1
              kpFields.push(field)
            }
          })
        }
        for (let i = 0; i < tableFullColumn.length; i++) {
          const column = tableFullColumn[i]
          const { field, type, editRender, cellRender } = column
          if (field && !type && (editRender || cellRender) && !addFdMaps[field] && !excludeFdMaps[field]) {
            addFdMaps[field] = 1
            kpFields.push(field)
          }
        }
      }
      return kpFields
    },
    computeTableBorder() {
      const $xeTable = this
      const props = $xeTable

      const { border } = props
      if (border === true) {
        return 'full'
      }
      if (border) {
        return border
      }
      return 'default'
    },
    /**
     * 判断列全选的复选框是否禁用
     */
    computeIsAllCheckboxDisabled() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable
      const reactData = $xeTable as unknown as TableReactData
      const internalData = $xeTable as unknown as TableInternalData

      const { treeConfig } = props
      const { tableData } = reactData
      const { tableFullData } = internalData
      const checkboxOpts = $xeTable.computeCheckboxOpts
      const { strict, checkMethod } = checkboxOpts
      if (strict) {
        if (tableData.length || tableFullData.length) {
          if (checkMethod) {
            if (treeConfig) {
              // 暂时不支持树形结构
            }
            // 如果所有行都被禁用
            return tableFullData.every((row) => !checkMethod({ $table: $xeTable, row }))
          }
          return false
        }
        return true
      }
      return false
    },
    isAllCheckboxDisabled() {
      return this.computeIsAllCheckboxDisabled
    },
    computeVirtualScrollBars() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData

      const { overflowX, scrollXLoad, overflowY, scrollYLoad } = reactData
      return {
        x: overflowX && scrollXLoad,
        y: overflowY && scrollYLoad
      }
    },
    computeRowGroupFields() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      const aggregateOpts = $xeTable.computeAggregateOpts
      return aggregateOpts.groupFields
    },
    computeRowGroupColumns() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData
      const internalData = $xeTable as unknown as TableInternalData

      const { rowGroupList } = reactData
      const { fullColumnFieldData } = internalData
      const rgColumns: VxeTableDefines.ColumnInfo[] = []
      rowGroupList.forEach((aggConf) => {
        const colRest = fullColumnFieldData.get(aggConf.field)
        if (colRest) {
          rgColumns.push(colRest.column)
        }
      })
      return rgColumns
    },
    computeAggFuncColumns() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData

      const { rowGroupList, tableColumn } = reactData
      if (rowGroupList.length) {
        return tableColumn.filter((column) => column.field && column.aggFunc)
      }
      return []
    },
    computeUndoRedoHistoryOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.undoRedoHistoryConfig, props.undoRedoHistoryConfig)
    },
    computeRendererOpts() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      return Object.assign({}, getConfig().table.rendererConfig, props.rendererConfig)
    },
    combineTabsResizeFlag() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const $xeTabs = $xeTable.$xeTabs

      return $xeTabs ? $xeTabs.reactData.resizeFlag : null
    },
    combineModalResizeFlag() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const $xeModal = $xeTable.$xeModal

      return $xeModal ? $xeModal.reactData.resizeFlag : null
    },
    combineSplitterResizeFlag() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const $xeSplitter = $xeTable.$xeSplitter

      return $xeSplitter ? $xeSplitter.reactData.resizeFlag : null
    },
    computeVxeLanguage() {
      return VxeUI.getLanguage()
    }
  } as any,
  watch: {
    data(value: any) {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData

      const { initStatus } = this
      // if (value && value.length >= 20000) {
      //   warnLog('vxe.error.errLargeData', ['loadData(data), reloadData(data)'])
      // }
      const internalData = $xeTable as unknown as TableInternalData
      const loadPromise = this.loadTableData(value || [], true, true)
      const loadToken = internalData.rowCacheMapFlag
      loadPromise.then(() => {
        if (loadToken !== internalData.rowCacheMapFlag) {
          return
        }
        const { scrollXLoad, scrollYLoad, expandColumn } = reactData
        const expandOpts = $xeTable.computeExpandOpts
        this.inited = true
        this.initStatus = true
        if (!initStatus) {
          this.handleLoadDefaults()
        }
        // const checkboxColumn = this.tableFullColumn.find(column => column.type === 'checkbox')
        // if (checkboxColumn && this.tableFullData.length > 300 && !this.checkboxOpts.checkField) {
        //   warnLog('vxe.error.checkProp', ['checkbox-config.checkField'])
        // }
        if ((scrollXLoad || scrollYLoad) && expandColumn && expandOpts.mode !== 'fixed') {
          warnLog('vxe.error.scrollErrProp', ['column.type=expand'])
        }
        this.recalculate()
      })
    },
    staticColumns(value: any) {
      this.$nextTick(() => this.handleInitColumn(XEUtils.clone(value)))
    },
    tableColumn() {
      this.analyColumnWidth()
    },
    upDataFlag() {
      this.$nextTick().then(() => this.updateData())
    },
    reColumnFlag() {
      this.$nextTick().then(() => this.refreshColumn())
    },

    computeSize() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    showHeader() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    showFooter() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    showHeaderOverflow() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    showOverflow() {
      const $xeTable = this

      updateColumnAllOverflow($xeTable)
      $xeTable.reLayoutFlag++
    },
    showFooterOverflow() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    overflowX() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    overflowY() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    height() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    maxHeight() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    minHeight() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    computeVxeLanguage() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    computeIsVScrollbar() {
      const $xeTable = this

      $xeTable.$nextTick(() => {
        bindScrollbarResize($xeTable)
        $xeTable.$nextTick(() => {
          $xeTable.reLayoutFlag++
        })
      })
    },
    computeScrollbarXToTop() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    computeScrollbarYToLeft() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    computeScrollXVisible() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    computeScrollYVisible() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    computeScrollXHeight() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    computeScrollYWidth() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    computeCellHeitht() {
      const $xeTable = this

      $xeTable.reLayoutFlag++
    },
    reLayoutFlag() {
      const $xeTable = this

      $xeTable.$nextTick().then(() => {
        $xeTable.recalculate(true)
      })
    },
    computeShowTreeLine() {
      const $xeTable = this

      $xeTable.lineFlag++
    },
    computeShowTreeRootLine() {
      const $xeTable = this

      $xeTable.lineFlag++
    },
    lineFlag() {
      const $xeTable = this

      $xeTable.updateAfterDataIndex()
    },
    reScrollFlag() {
      const $xeTable = this

      $xeTable.updateScrollbar().then(() => {
        $xeTable.updateScrollbar()
      })
    },

    footerData() {
      this.footFlag++
    },
    footFlag() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const internalData = $xeTable as unknown as TableInternalData

      const { footerFullDataRowData } = internalData
      footerFullDataRowData.clear()
      $xeTable.updateFooter()
    },

    updateColFlag() {
      this.kfFlag++
    },
    computeKeepFields() {
      this.kfFlag++
    },
    kfFlag() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const internalData = $xeTable as unknown as TableInternalData

      const { keepUpdateFieldMaps } = internalData
      const keepFields = $xeTable.computeKeepFields
      keepUpdateFieldMaps.clear()
      keepFields.forEach((field) => {
        keepUpdateFieldMaps.add(field)
      })
    },

    syncResize(value: any) {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      if (value) {
        handleUpdateResize($xeTable)
        $xeTable.$nextTick(() => {
          handleUpdateResize($xeTable)
          setTimeout(() => handleUpdateResize($xeTable))
        })
      }
    },

    autoResize() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      handleAutoResizeChange($xeTable)
    },

    combineTabsResizeFlag() {
      this.layoutReFlag++
    },
    combineModalResizeFlag() {
      this.layoutReFlag++
    },
    combineSplitterResizeFlag() {
      this.layoutReFlag++
    },
    layoutReFlag() {
      this.handleGlobalResizeEvent()
    },

    mergeCells(value: any) {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      handleUpdateMergeBodyCells($xeTable, value)
    },
    mergeHeaderCells(value: any) {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

      handleUpdateMergeHeaderCells($xeTable, value)
    },
    mergeFooterCells() {
      this.mergeFooteCellFlag++
    },
    mergeFooterItems() {
      this.mergeFooteCellFlag++
    },
    mergeFooteCellFlag() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const props = $xeTable

      const mFooterCells = props.mergeFooterCells || props.mergeFooterItems
      handleUpdateMergeFooterCells($xeTable, mFooterCells || [])
    },

    computeRowGroupFields(val: any) {
      const $xeTable = this

      $xeTable.handleUpdateRowGroup(val)
    },
    computeRowField() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData
      const internalData = $xeTable as unknown as TableInternalData

      // 行主键被改变，重载表格
      const { inited, tableFullData } = internalData
      if (inited) {
        handleKeyField($xeTable)
        reactData.tableData = []
        $xeTable.$nextTick(() => {
          $xeTable.reloadData(tableFullData)
        })
      }
    },
    computeAggregateMode() {
      const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
      const reactData = $xeTable as unknown as TableReactData
      const internalData = $xeTable as unknown as TableInternalData

      if (reactData.isRowGroupStatus) {
        this.loadTableData(internalData.tableSynchData, false, true)
      }
    }
  } as any,
  created() {
    const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
    const props = $xeTable
    const internalData = $xeTable as unknown as TableInternalData

    // 兼容历史版本
    XEUtils.assign(internalData, createInternalData())

    const customOpts = $xeTable.computeCustomOpts

    $xeTable.customStoreDB = dbUtils
      ? dbUtils.createStore(customStorageKey, {
        driver: customOpts.storeDriver
      })
      : null

    handleKeyField($xeTable)

    const { editConfig, exportConfig, importConfig, treeConfig, minHeight, keepSource, areaConfig } = props
    const { scrollXStore, scrollYStore } = internalData
    const columnOpts = $xeTable.computeColumnOpts
    const columnDragOpts = $xeTable.computeColumnDragOpts
    const editOpts = $xeTable.computeEditOpts
    const treeOpts = $xeTable.computeTreeOpts
    const radioOpts = $xeTable.computeRadioOpts
    const checkboxOpts = $xeTable.computeCheckboxOpts
    const expandOpts = $xeTable.computeExpandOpts
    const rowOpts = $xeTable.computeRowOpts
    const mouseOpts = $xeTable.computeMouseOpts
    const exportOpts = $xeTable.computeExportOpts
    const importOpts = $xeTable.computeImportOpts
    // const currentRowOpts = $xeTable.computeCurrentRowOpts
    // const currentColumnOpts = $xeTable.computeCurrentColumnOpts
    const keyboardOpts = $xeTable.computeKeyboardOpts
    const aggregateOpts = $xeTable.computeAggregateOpts
    const rowDragOpts = $xeTable.computeRowDragOpts
    const areaOpts = $xeTable.computeAreaOpts
    const sortOpts = $xeTable.computeSortOpts
    const filterOpts = $xeTable.computeFilterOpts
    const scrollbarOpts = $xeTable.computeScrollbarOpts
    const { groupFields } = aggregateOpts

    if (props.rowId) {
      warnLog('vxe.error.delProp', ['row-id', 'row-config.keyField'])
    }
    if (props.rowKey) {
      warnLog('vxe.error.delProp', ['row-key', 'row-config.useKey'])
    }
    if (props.columnKey) {
      warnLog('vxe.error.delProp', ['column-id', 'column-config.useKey'])
    }
    if (!(props.rowId || rowOpts.keyField) && (checkboxOpts.reserve || checkboxOpts.checkRowKeys || radioOpts.reserve || radioOpts.checkRowKey || expandOpts.expandRowKeys || treeOpts.expandRowKeys)) {
      warnLog('vxe.error.reqProp', ['row-config.keyField'])
    }
    if (editConfig) {
      if (!keepSource) {
        if (editOpts.showStatus || editOpts.showUpdateStatus || editOpts.showInsertStatus) {
          warnLog('vxe.error.reqSupportProp', ['edit-config.showStatus | showUpdateStatus | showInsertStatus', 'keep-source'])
        }
        // if (keyboardOpts.isUndoRedo) {
        //   warnLog('vxe.error.reqSupportProp', ['keyboard-config.isUndoRedo', 'keep-source'])
        // }
      }
    }
    // if (treeConfig && (treeOpts.showLine || treeOpts.line) && !showOverflow) {
    //   warnLog('vxe.error.reqProp', ['show-overflow'])
    // }
    // if (treeConfig && !treeOpts.transform && props.stripe) {
    //   warnLog('vxe.error.noTree', ['stripe'])
    // }
    if (treeConfig && !treeOpts.transform) {
      if (sortOpts.isDeep) {
        warnLog('vxe.error.reqSupportProp', ['transform=false', 'sort-config.isDeep=false'])
      }
      if (filterOpts.isDeep) {
        warnLog('vxe.error.reqSupportProp', ['transform=false', 'filter-config.isDeep=false'])
      }
    }
    if (props.showFooter && !(props.footerMethod || props.footerData)) {
      warnLog('vxe.error.reqProp', ['footer-data | footer-method'])
    }
    if (rowOpts.height) {
      warnLog('vxe.error.delProp', ['row-config.height', 'cell-config.height'])
    }
    if (this.tooltipOpts.enabled) {
      warnLog('vxe.error.delProp', ['tooltip-config.enabled', 'tooltip-config.showAll'])
    }
    if (this.highlightCurrentRow) {
      warnLog('vxe.error.delProp', ['highlight-current-row', 'row-config.isCurrent'])
    }
    if (this.highlightHoverRow) {
      warnLog('vxe.error.delProp', ['highlight-hover-row', 'row-config.isHover'])
    }
    if (this.highlightCurrentColumn) {
      warnLog('vxe.error.delProp', ['highlight-current-column', 'column-config.isCurrent'])
    }
    if (this.highlightHoverColumn) {
      warnLog('vxe.error.delProp', ['highlight-hover-column', 'column-config.isHover'])
    }
    if (props.resizable) {
      warnLog('vxe.error.delProp', ['resizable', 'column-config.resizable'])
    }
    // if (props.virtualXConfig && props.scrollX) {
    //   warnLog('vxe.error.notSupportProp', ['virtual-x-config', 'scroll-x', 'scroll-x=null'])
    // }
    // if (props.virtualYConfig && props.scrollY) {
    //   warnLog('vxe.error.notSupportProp', ['virtual-y-config', 'scroll-y', 'scroll-y=null'])
    // }
    if (props.aggregateConfig && props.rowGroupConfig) {
      warnLog('vxe.error.notSupportProp', ['aggregate-config', 'row-group-config', 'row-group-config=null'])
    }
    // if (props.scrollY) {
    //   warnLog('vxe.error.delProp', ['scroll-y', 'virtual-y-config'])
    // }
    // if (props.scrollX) {
    //   warnLog('vxe.error.delProp', ['scroll-x', 'virtual-x-config'])
    // }
    // 检查导入导出类型，如果自定义导入导出方法，则不校验类型
    if (hasEnableConf(importConfig, importOpts) && importOpts.types && !importOpts.importMethod && !XEUtils.includeArrays(XEUtils.keys(importOpts._typeMaps), importOpts.types)) {
      warnLog('vxe.error.errProp', [`export-config.types=${importOpts.types.join(',')}`, importOpts.types.filter((type) => XEUtils.includes(XEUtils.keys(importOpts._typeMaps), type)).join(',') || XEUtils.keys(importOpts._typeMaps).join(',')])
    }
    if (hasEnableConf(exportConfig, exportOpts) && exportOpts.types && !exportOpts.exportMethod && !XEUtils.includeArrays(XEUtils.keys(exportOpts._typeMaps), exportOpts.types)) {
      warnLog('vxe.error.errProp', [`export-config.types=${exportOpts.types.join(',')}`, exportOpts.types.filter((type) => XEUtils.includes(XEUtils.keys(exportOpts._typeMaps), type)).join(',') || XEUtils.keys(exportOpts._typeMaps).join(',')])
    }
    if (hasEnableConf(exportConfig, exportOpts) && XEUtils.isBoolean((exportOpts as any).isAllExpand)) {
      warnLog('vxe.error.delProp', ['isAllExpand', 'isTreeAllExpanded'])
    }

    if (!props.id) {
      if ((props.customConfig ? isEnableConf(customOpts) : customOpts.enabled) && customOpts.storage) {
        errLog('vxe.error.reqProp', ['id'])
      }
    }
    if (treeConfig && checkboxOpts.range) {
      errLog('vxe.error.noTree', ['checkbox-config.range'])
    }
    if (rowOpts.height && !this.showOverflow) {
      warnLog('vxe.error.notProp', ['table.show-overflow'])
    }
    if (!$xeTable.triggerClAaMnEvent) {
      if (hasEnableConf(areaConfig, areaOpts)) {
        warnLog('vxe.error.notProp', ['area-config'])
      }
      if (props.clipConfig) {
        warnLog('vxe.error.notProp', ['clip-config'])
      }
      if (props.fnrConfig) {
        warnLog('vxe.error.notProp', ['fnr-config'])
      }
      if (mouseOpts.area) {
        errLog('vxe.error.notProp', ['mouse-config.area'])
        return
      }
      if (mouseOpts.area && areaOpts.selectCellByHeader && columnOpts.drag && columnDragOpts.trigger === 'cell') {
        errLog('vxe.error.notSupportProp', ['area-config.selectCellByHeader & column-config.drag', 'column-drag-config.trigger=cell', 'column-drag-config.trigger=default | area-config.selectCellByHeader=false'])
      }
      if (mouseOpts.area && props.spanMethod) {
        warnLog('vxe.error.notSupportProp', ['mouse-config.area', 'span-method', 'merge-cells'])
      }
    }
    if (!$xeTable.handlePtTableAggData) {
      if (customOpts.allowGroup) {
        errLog('vxe.error.notProp', ['custom-config.allowGroup'])
        return
      }
      if (customOpts.allowValues) {
        errLog('vxe.error.notProp', ['custom-config.allowValues'])
        return
      }
    }
    if (treeConfig && rowOpts.drag && !treeOpts.transform) {
      warnLog('vxe.error.notSupportProp', ['row-config.drag', 'tree-config.transform=false', 'tree-config.transform=true'])
    }
    if (treeConfig && rowDragOpts.isCrossTableDrag && !rowDragOpts.isCrossDrag) {
      errLog('vxe.error.reqSupportProp', ['tree-config & row-drag-config.isCrossTableDrag', 'row-drag-config.isCrossDrag'])
    }
    if (props.dragConfig) {
      warnLog('vxe.error.delProp', ['drag-config', 'row-drag-config'])
    }
    if (props.rowGroupConfig) {
      warnLog('vxe.error.delProp', ['row-group-config', 'aggregate-config'])
    }
    if (aggregateOpts.countFields) {
      warnLog('vxe.error.delProp', ['row-group-config.countFields', 'column.agg-func'])
    }
    if (aggregateOpts.aggregateMethod) {
      warnLog('vxe.error.delProp', ['row-group-config.aggregateMethod', 'aggregate-config.calcValuesMethod'])
    }
    if (aggregateOpts.countMethod) {
      warnLog('vxe.error.delProp', ['aggregate-config.countMethod', 'aggregate-config.calcValuesMethod'])
    }
    if (props.treeConfig && treeOpts.children) {
      warnLog('vxe.error.delProp', ['tree-config.children', 'tree-config.childrenField'])
    }
    if (props.treeConfig && treeOpts.line) {
      warnLog('vxe.error.delProp', ['tree-config.line', 'tree-config.showLine'])
    }
    if (mouseOpts.area && mouseOpts.selected) {
      warnLog('vxe.error.errConflicts', ['mouse-config.area', 'mouse-config.selected'])
    }
    if (mouseOpts.area && props.treeConfig && !treeOpts.transform) {
      errLog('vxe.error.notSupportProp', ['mouse-config.area', 'tree-config.transform=false', 'tree-config.transform=true'])
    }
    if (props.editConfig) {
      if (editOpts.activeMethod) {
        warnLog('vxe.error.delProp', ['edit-config.activeMethod', 'edit-config.beforeEditMethod'])
      }
      if (editOpts.beforeEditMethod && editOpts.beforeEditAsyncMethod) {
        errLog('vxe.error.errConflicts', ['edit-config.beforeEditMethod', 'edit-config.beforeEditAsyncMethod'])
      }
      if (keyboardOpts.isEdit && editOpts.beforeEditAsyncMethod) {
        warnLog('vxe.error.errConflicts', ['keyboard-config.isEdit', 'edit-config.beforeEditAsyncMethod'])
      }
    }
    if (checkboxOpts.halfField) {
      warnLog('vxe.error.delProp', ['checkbox-config.halfField', 'checkbox-config.indeterminateField'])
    }
    if (props.editConfig && isEnableConf(editOpts) && props.editRules && (minHeight === 0 || minHeight === '0')) {
      warnLog('vxe.error.reqSupportProp', ['edit-config & edit-rules', 'min-height'])
    }

    if (treeConfig) {
      XEUtils.arrayEach(['rowField', 'parentField', 'childrenField', 'hasChildField', 'mapChildrenField'], (key) => {
        const val = treeOpts[key as 'rowField']
        if (val && val.indexOf('.') > -1) {
          errLog('vxe.error.errProp', [`${key}=${val}`, `${key}=${val.split('.')[0]}`])
        }
      })
    }

    // 在 v3.0 中废弃 context-menu
    if (this.contextMenu) {
      warnLog('vxe.error.delProp', ['context-menu', 'menu-config'])
      if (!XEUtils.isObject(this.contextMenu)) {
        warnLog('vxe.error.errProp', [`table.context-menu=${this.contextMenu}`, 'table.context-menu={}'])
      }
    }
    if (props.menuConfig && !XEUtils.isObject(props.menuConfig)) {
      warnLog('vxe.error.errProp', [`table.menu-config=${props.menuConfig}`, 'table.menu-config={}'])
    }
    if (props.exportConfig && !XEUtils.isObject(props.exportConfig)) {
      warnLog('vxe.error.errProp', [`table.export-config=${props.exportConfig}`, 'table.export-config={}'])
    }
    if (props.importConfig && !XEUtils.isObject(props.importConfig)) {
      warnLog('vxe.error.errProp', [`table.import-config=${props.importConfig}`, 'table.import-config={}'])
    }
    if (props.printConfig && !XEUtils.isObject(props.printConfig)) {
      warnLog('vxe.error.errProp', [`table.print-config=${props.printConfig}`, 'table.print-config={}'])
    }
    if (props.treeConfig && !XEUtils.isObject(props.treeConfig)) {
      warnLog('vxe.error.errProp', [`table.tree-config=${props.treeConfig}`, 'table.tree-config={}'])
    }
    if (props.customConfig && !XEUtils.isObject(props.customConfig)) {
      warnLog('vxe.error.errProp', [`table.custom-config=${props.customConfig}`, 'table.custom-config={}'])
    }
    if (props.editConfig && !XEUtils.isObject(props.editConfig)) {
      warnLog('vxe.error.errProp', [`table.edit-config=${props.editConfig}`, 'table.edit-config={}'])
    }
    if (props.emptyRender && !XEUtils.isObject(props.emptyRender)) {
      warnLog('vxe.error.errProp', [`table.empty-render=${props.emptyRender}`, 'table.empty-render={}'])
    }

    if (rowOpts.currentMethod) {
      warnLog('vxe.error.delProp', ['row-config.currentMethod', 'current-row-config.beforeSelectMethod'])
    }
    if (columnOpts.currentMethod) {
      warnLog('vxe.error.delProp', ['row-config.currentMethod', 'current-column-config.beforeSelectMethod'])
    }
    // if ((rowOpts.isCurrent || highlightCurrentRow) && hasEnableConf(keyboardConfig, keyboardOpts) && keyboardOpts.isArrow && !XEUtils.isBoolean(currentRowOpts.isFollowSelected)) {
    //   warnLog('vxe.error.notConflictProp', ['row-config.isCurrent & keyboard-config.isArrow', 'current-row-config.isFollowSelected'])
    // }
    // if ((columnOpts.isCurrent || highlightCurrentColumn) && hasEnableConf(keyboardConfig, keyboardOpts) && keyboardOpts.isArrow && !XEUtils.isBoolean(currentColumnOpts.isFollowSelected)) {
    //   warnLog('vxe.error.notConflictProp', ['column-config.isCurrent & keyboard-config.isArrow', 'current-column-config.isFollowSelected'])
    // }

    // 如果不支持虚拟滚动
    // if (props.spanMethod) {
    //   if (virtualXOpts.enabled) {
    //     warnLog('vxe.error.notConflictProp', ['span-method', 'virtual-x-config.enabled=false'])
    //   }
    //   if (virtualYOpts.enabled) {
    //     warnLog('vxe.error.notConflictProp', ['span-method', 'virtual-y-config.enabled=false'])
    //   }
    // }
    // if (props.footerSpanMethod) {
    //   if (virtualXOpts.enabled) {
    //     warnLog('vxe.error.notConflictProp', ['footer-span-method', 'virtual-x-config.enabled=false'])
    //   }
    // }

    // 检查是否有安装需要的模块
    // if (props.editConfig && !$xeTable.insert) {
    //   errLog('vxe.error.reqModule', ['Edit'])
    // }
    // if (props.editRules && !$xeTable.validate) {
    //   errLog('vxe.error.reqModule', ['Validator'])
    // }
    // if ((checkboxOpts.range || hasEnableConf(keyboardConfig, keyboardOpts) || hasEnableConf(mouseConfig, mouseOpts)) && !$xeTable.handleCellMousedownEvent) {
    //   errLog('vxe.error.reqModule', ['Keyboard'])
    // }
    // if ((hasEnableConf(printConfig, printOpts) || hasEnableConf(importConfig, importOpts) || hasEnableConf(exportConfig, exportOpts)) && !$xeTable.exportData) {
    //   errLog('vxe.error.reqModule', ['Export'])
    // }

    if (scrollbarOpts.x) {
      warnLog('vxe.error.delProp', ['scrollbar-config.x', 'scrollbar-config.xConfig'])
    }
    if (scrollbarOpts.y) {
      warnLog('vxe.error.delProp', ['scrollbar-config.y', 'scrollbar-config.yConfig'])
    }

    Object.assign(scrollYStore, {
      startIndex: 0,
      endIndex: 1,
      visibleSize: 0
    })
    Object.assign(scrollXStore, {
      startIndex: 0,
      endIndex: 1,
      visibleSize: 0
    })

    this.handleUpdateRowGroup(groupFields)

    this.initData()

    globalEvents.on($xeTable, 'paste', this.handleGlobalPasteEvent)
    globalEvents.on($xeTable, 'copy', this.handleGlobalCopyEvent)
    globalEvents.on($xeTable, 'cut', this.handleGlobalCutEvent)
    globalEvents.on($xeTable, 'mousedown', this.handleGlobalMousedownEvent)
    globalEvents.on($xeTable, 'blur', this.handleGlobalBlurEvent)
    globalEvents.on($xeTable, 'mousewheel', this.handleGlobalMousewheelEvent)
    globalEvents.on($xeTable, 'keydown', this.handleGlobalKeydownEvent)
    globalEvents.on($xeTable, 'resize', this.handleGlobalResizeEvent)
    globalEvents.on($xeTable, 'scroll', this.handleGlobalScrollEvent)
    globalEvents.on($xeTable, 'contextmenu', this.handleGlobalContextmenuEvent)
    $xeTable.preventEvent(null, 'created')
  },
  mounted() {
    const $xeTable = this
    const props = $xeTable
    const internalData = $xeTable as unknown as TableInternalData
    const $xeGrid = $xeTable.$xeGrid
    const $xeGantt = $xeTable.$xeGantt
    const $xeGGWrapper = $xeGrid || $xeGantt

    const columnOpts = $xeTable.computeColumnOpts
    const rowOpts = $xeTable.computeRowOpts
    const customOpts = $xeTable.computeCustomOpts
    const virtualYOpts = $xeTable.computeVirtualYOpts

    if ($xeGantt) {
      const classifyWrapperEl = $xeGantt.$refs.refClassifyWrapperElem as HTMLDivElement
      const teleportWrapperEl = $xeTable.$refs.refTeleportWrapper as HTMLDivElement
      if (classifyWrapperEl) {
        if (teleportWrapperEl) {
          classifyWrapperEl.appendChild(teleportWrapperEl)
        }
        internalData.teleportToWrapperElem = classifyWrapperEl
      }
    }
    if ($xeGGWrapper) {
      const popupContainerElem = $xeGGWrapper.$refs.refPopupContainerElem as HTMLDivElement
      const popupWrapperEl = $xeTable.$refs.refPopupWrapperElem as HTMLDivElement
      if (popupContainerElem) {
        if (popupWrapperEl) {
          popupContainerElem.appendChild(popupWrapperEl)
        }
        internalData.popupToWrapperElem = popupContainerElem
      }
    }

    if (columnOpts.drag || rowOpts.drag || customOpts.allowSort) {
      initTpImg()
    }

    const { $listeners } = this
    if (!this.menuConfig && ($listeners['menu-click'] || $listeners['cell-menu'] || $listeners['header-cell-menu'] || $listeners['footer-cell-menu'])) {
      warnLog('vxe.error.reqProp', ['menu-config'])
    }
    if (!this.tooltipConfig && ($listeners['cell-mouseenter'] || $listeners['cell-mouseleave'])) {
      warnLog('vxe.error.reqProp', ['tooltip-config'])
    }

    $xeTable.$nextTick(() => {
      const { autoResize } = props
      const { elemStore } = internalData

      // 使用已安装的组件，如果未安装则不渲染
      const VxeUILoadingComponent = VxeUI.getComponent('VxeLoading')
      const VxeUITooltipComponent = VxeUI.getComponent('VxeTooltip')

      const { showOverflow, showHeaderOverflow, showFooterOverflow } = props
      const isVScrollbar = $xeTable.computeIsVScrollbar
      const tooltipOpts = $xeTable.computeTooltipOpts
      const headerTooltipOpts = $xeTable.computeHeaderTooltipOpts
      const footerTooltipOpts = $xeTable.computeFooterTooltipOpts
      if (props.loading) {
        if (!VxeUILoadingComponent && !this.$scopedSlots.loading) {
          errLog('vxe.error.reqComp', ['vxe-loading'])
          errLog('vxe.error.errProp', ['loading=true', 'loading=false | <template #loading>...</template>'])
        }
      }
      if (!VxeUITooltipComponent) {
        let useOvTip = false
        if (showOverflow === 'tooltip') {
          useOvTip = true
          errLog('vxe.error.errProp', ['show-overflow=' + showOverflow, 'show-overflow=false,title,ellipsis'])
        }
        if (showOverflow === true && tooltipOpts.mode === 'tooltip') {
          useOvTip = true
          errLog('vxe.error.notSupportProp', ['show-overflow=' + showOverflow, 'tooltip-config.mode=tooltip', 'tooltip-config.mode=title,ellipsis'])
        }
        if (showHeaderOverflow === 'tooltip') {
          useOvTip = true
          errLog('vxe.error.errProp', ['show-header-overflow=' + showHeaderOverflow, 'show-header-overflow=false,title,ellipsis'])
        }
        if (showHeaderOverflow === true && headerTooltipOpts.mode === 'tooltip') {
          useOvTip = true
          errLog('vxe.error.notSupportProp', ['show-header-overflow=' + showHeaderOverflow, 'header-tooltip-config.mode=tooltip', 'header-tooltip-config.mode=title,ellipsis'])
        }
        if (showFooterOverflow === 'tooltip') {
          useOvTip = true
          errLog('vxe.error.errProp', ['show-footer-overflow=' + showFooterOverflow, 'show-footer-overflow=false,title,ellipsis'])
        }
        if (showFooterOverflow === true && footerTooltipOpts.mode === 'tooltip') {
          useOvTip = true
          errLog('vxe.error.notSupportProp', ['show-footer-overflow=' + showFooterOverflow, 'footer-tooltip-config.mode=tooltip', 'footer-tooltip-config.mode=title,ellipsis'])
        }
        if (useOvTip) {
          errLog('vxe.error.reqComp', ['vxe-tooltip'])
        }
      }

      const el = $xeTable.$refs.refElem as HTMLDivElement
      if (isVScrollbar) {
        const viewInnerEl = getRefElem(elemStore['main-body-table'])
        const scrollObserver = globalResize.create(() => {
          $xeTable.reScrollFlag++
        })
        if (el) {
          scrollObserver.observe(el)
        }
        if (viewInnerEl) {
          scrollObserver.observe(viewInnerEl)
        }
        internalData.scrollObserver = scrollObserver
      }
      if (autoResize) {
        handleAutoResizeChange($xeTable)
      }
    })

    if (virtualYOpts.mode !== 'scroll') {
      const tableViewportEl = $xeTable.$refs.refTableViewportElem as HTMLDivElement
      if (tableViewportEl) {
        tableViewportEl.addEventListener('wheel', $xeTable.triggerBodyWheelEvent, { passive: false })
      }
    }

    $xeTable.preventEvent(null, 'mounted')
  },
  activated() {
    this.recalculate().then(() => this.refreshScroll())
    this.preventEvent(null, 'activated')
  },
  deactivated() {
    const $xeTable = this
    const reactData = $xeTable as unknown as TableReactData
    const internalData = $xeTable as unknown as TableInternalData

    const { filterStore } = reactData
    if (filterStore.visible) {
      $xeTable.clearFilter()
    }
    $xeTable.closeTooltip()
    internalData.isActivated = false
    this.preventEvent(null, 'deactivated')
  },
  beforeDestroy() {
    const $xeTable = this
    const reactData = $xeTable as unknown as TableReactData
    const internalData = $xeTable as unknown as TableInternalData

    const { resizeObserver, scrollObserver, _sToTime, rceTimeout, lxTimeout, lyTimeout, lcsTimeout, tooltipTimeout, keyCtxTimeout, treeEATime, autoHeightTimer1, autoHeightTimer2 } = internalData

    const timeouts = [_sToTime, rceTimeout, lxTimeout, lyTimeout, lcsTimeout, tooltipTimeout, keyCtxTimeout, treeEATime, autoHeightTimer1, autoHeightTimer2]
    timeouts.forEach((timer) => {
      if (timer) {
        clearTimeout(timer)
      }
    })

    const teleportWrapperEl = $xeTable.$refs.refTeleportWrapper as HTMLDivElement
    if (teleportWrapperEl && teleportWrapperEl.parentElement) {
      teleportWrapperEl.parentElement.removeChild(teleportWrapperEl)
    }
    const popupWrapperEl = $xeTable.$refs.refPopupWrapperElem as HTMLDivElement
    if (popupWrapperEl && popupWrapperEl.parentElement) {
      popupWrapperEl.parentElement.removeChild(popupWrapperEl)
    }
    const customPopupToElem = $xeTable.$refs.refCustomPopupToElem as HTMLDivElement
    if (customPopupToElem && customPopupToElem.parentElement) {
      customPopupToElem.parentElement.removeChild(customPopupToElem)
    }

    const tableViewportEl = $xeTable.$refs.refTableViewportElem as HTMLDivElement
    if (tableViewportEl) {
      tableViewportEl.removeEventListener('wheel', $xeTable.triggerBodyWheelEvent)
    }

    if (scrollObserver) {
      scrollObserver.disconnect()
    }
    if (resizeObserver) {
      resizeObserver.disconnect()
    }

    $xeTable.closeTooltip()
    $xeTable.closeFilter()
    $xeTable.closeMenu()

    globalEvents.off($xeTable, 'paste')
    globalEvents.off($xeTable, 'copy')
    globalEvents.off($xeTable, 'cut')
    globalEvents.off($xeTable, 'mousedown')
    globalEvents.off($xeTable, 'blur')
    globalEvents.off($xeTable, 'mousewheel')
    globalEvents.off($xeTable, 'keydown')
    globalEvents.off($xeTable, 'resize')
    globalEvents.off($xeTable, 'scroll')
    globalEvents.off($xeTable, 'contextmenu')

    $xeTable.preventEvent(null, 'beforeDestroy')

    XEUtils.assign(reactData, createReactData())
    XEUtils.assign(internalData, createInternalData())
  },
  destroyed() {
    const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods

    $xeTable.preventEvent(null, 'destroyed')
  },
  render(h: CreateElement) {
    // 使用已安装的组件，如果未安装则不渲染
    const VxeUILoadingComponent = VxeUI.getComponent('VxeLoading')
    const VxeUITooltipComponent = VxeUI.getComponent('VxeTooltip')

    const $xeTable = this as VxeTableConstructor & VxeTablePrivateMethods
    const $xeGrid = $xeTable.$xeGrid
    const $xeGantt = $xeTable.$xeGantt
    const props = $xeTable
    const slots = $xeTable.$scopedSlots
    const reactData = $xeTable as unknown as TableReactData

    const { xID } = $xeTable

    const { loading, stripe, showHeader, height, treeConfig, mouseConfig, showFooter, highlightCell, highlightHoverRow, highlightHoverColumn, editConfig, editRules, importConfig, exportConfig, printConfig } = props
    const { isGroup, overflowX, overflowY, scrollXLoad, scrollYLoad, tableData, initStore, isRowGroupStatus, columnStore, filterStore, customStore, tooltipStore } = reactData
    const { leftList, rightList } = columnStore
    const isVScrollbar = $xeTable.computeIsVScrollbar
    const loadingSlot = slots.loading
    const tipSlots = {
      header: slots.headerTooltip || slots['header-tooltip'],
      body: slots.tooltip,
      footer: slots.footerTooltip || slots['footer-tooltip']
    }
    const currTooltipSlot = tooltipStore.visible && tooltipStore.type ? tipSlots[tooltipStore.type] : null
    const tableStyle = $xeTable.computeTableStyle
    const rowDragOpts = $xeTable.computeRowDragOpts
    const tableTipConfig = $xeTable.computeTableTipConfig
    const validTipConfig = $xeTable.computeValidTipConfig
    const validOpts = $xeTable.computeValidOpts
    const checkboxOpts = $xeTable.computeCheckboxOpts
    const showTreeLine = $xeTable.computeShowTreeLine
    const rowOpts = $xeTable.computeRowOpts
    const columnOpts = $xeTable.computeColumnOpts
    const vSize = $xeTable.computeSize
    const tableBorder = $xeTable.computeTableBorder
    const mouseOpts = $xeTable.computeMouseOpts
    const areaOpts = $xeTable.computeAreaOpts
    const loadingOpts = $xeTable.computeLoadingOpts
    const isContentMenu = $xeTable.computeIsContentMenu
    const currLoading = reactData.isColLoading || reactData.isRowLoading || loading
    const resizableOpts = $xeTable.computeResizableOpts
    const isArea = hasEnableConf(mouseConfig, mouseOpts) && mouseOpts.area
    const columnDragOpts = $xeTable.computeColumnDragOpts
    const scrollbarXToTop = $xeTable.computeScrollbarXToTop
    const scrollbarYToLeft = $xeTable.computeScrollbarYToLeft
    const exportOpts = $xeTable.computeExportOpts
    const importOpts = $xeTable.computeImportOpts
    const printOpts = $xeTable.computePrintOpts
    const { isCrossTableDrag } = rowDragOpts
    const tbOns: {
      contextmenu: (...args: any[]) => void
      keydown: (...args: any[]) => void
      dragover?: (...args: any[]) => void
    } = {
      contextmenu: this.contextMenuEvent,
      keydown: this.keydownEvent
    }
    if (isCrossTableDrag && !tableData.length) {
      tbOns.dragover = $xeTable.handleCrossTableRowDragoverEmptyEvent
    }
    return h(
      'div',
      {
        ref: 'refElem',
        class: [
          'vxe-table',
          'vxe-table--render-default',
          `tid_${xID}`,
          `border--${tableBorder}`,
          isVScrollbar ? 'is--virtual-scrollbar' : 'is--native-scrollbar',
          `sx-pos--${scrollbarXToTop ? 'top' : 'bottom'}`,
          `sy-pos--${scrollbarYToLeft ? 'left' : 'right'}`,
          {
            [`size--${vSize}`]: vSize,
            [`valid-msg--${validOpts.msgMode}`]: !!editRules,
            'vxe-editable': !!editConfig,
            'old-cell-valid': editRules && getConfig().cellVaildMode === 'obsolete',
            'cell--highlight': highlightCell,
            'cell--selected': hasEnableConf(mouseConfig, mouseOpts) && mouseOpts.selected,
            'cell--area': isArea,
            'header-cell--area': isArea && areaOpts.selectCellByHeader,
            'body-cell--area': isArea && areaOpts.selectCellByBody,
            'row--highlight': rowOpts.isHover || highlightHoverRow,
            'column--highlight': columnOpts.isHover || highlightHoverColumn,
            'checkbox--range': checkboxOpts.range,
            'col--drag-cell': columnOpts.drag && columnDragOpts.trigger === 'cell',
            'is--header': showHeader,
            'not--header': !showHeader,
            'is--footer': showFooter,
            'not--footer': !showFooter,
            'is--group': isGroup,
            'is-row-group': isRowGroupStatus,
            'is--tree-line': treeConfig && showTreeLine,
            'is--fixed-left': leftList.length,
            'is--fixed-right': rightList.length,
            'is--animat': !!props.animat,
            'is--round': props.round,
            'is--stripe': !treeConfig && stripe,
            'is--loading': currLoading,
            'is--empty': !currLoading && !tableData.length,
            'is--scroll-y': overflowY,
            'not--scroll-y': !overflowY,
            'is--scroll-x': overflowX,
            'not--scroll-x': !overflowX,
            'is--virtual-x': scrollXLoad,
            'is--virtual-y': scrollYLoad
          }
        ],
        style: tableStyle,
        attrs: {
          spellcheck: false
        },
        on: tbOns
      },
      [
        /**
         * 隐藏列
         */
        h(
          'div',
          {
            key: 'tss',
            class: 'vxe-table-slots',
            ref: 'hideColumn'
          },
          this.$slots.default
        ),
        h(
          'div',
          {
            key: 'tvr',
            ref: 'refVarElem',
            class: 'vxe-table-vars'
          },
          [
            h('div', {
              class: 'vxe-table-var-xlarge'
            }),
            h('div', {
              class: 'vxe-table-var-large'
            }),
            h('div', {
              class: 'vxe-table-var-default'
            }),
            h('div', {
              class: 'vxe-table-var-medium'
            }),
            h('div', {
              class: 'vxe-table-var-small'
            }),
            h('div', {
              class: 'vxe-table-var-mini'
            })
          ]
        ),
        h(
          'div',
          {
            key: 'tw',
            class: 'vxe-table--render-wrapper'
          },
          isVScrollbar ? [renderVirtualBody(h, $xeTable)] : scrollbarXToTop ? [renderScrollX(h, $xeTable), renderNativeBody(h, $xeTable)] : [renderNativeBody(h, $xeTable), renderScrollX(h, $xeTable)]
        ),
        /**
         * 空数据
         */
        h(
          'div',
          {
            key: 'tn',
            ref: 'refEmptyPlaceholder',
            class: 'vxe-table--empty-place-wrapper',
            attrs: {
              xid: xID
            }
          },
          [
            h(
              'div',
              {
                class: 'vxe-table--empty-placeholder'
              },
              [
                h(
                  'div',
                  {
                    class: 'vxe-table--empty-content'
                  },
                  renderEmptyBody(h, $xeTable)
                )
              ]
            )
          ]
        ),
        /**
         * 边框线
         */
        h('div', {
          key: 'tl',
          class: 'vxe-table--border-line'
        }),
        /**
         * 列宽线
         */
        h(
          'div',
          {
            key: 'tcl',
            ref: 'refColResizeBar',
            class: 'vxe-table--resizable-col-bar'
          },
          resizableOpts.showDragTip
            ? [
                h('div', {
                  ref: 'refColResizeTip',
                  class: 'vxe-table--resizable-number-tip'
                })
              ]
            : []
        ),
        h(
          'div',
          {
            key: 'ttw'
          },
          [
            h(
              'div',
              {
                ref: 'refTeleportWrapper'
              },
              [
                /**
                 * 行高线
                 */
                h(
                  'div',
                  {
                    key: 'trl',
                    ref: 'refRowResizeBar',
                    class: 'vxe-table--resizable-row-bar'
                  },
                  resizableOpts.showDragTip
                    ? [
                        h('div', {
                          class: 'vxe-table--resizable-number-tip'
                        })
                      ]
                    : []
                ),
                /**
                 * 加载中
                 */
                VxeUILoadingComponent
                  ? h(VxeUILoadingComponent, {
                    key: 'lg',
                    class: 'vxe-table--loading',
                    props: {
                      value: currLoading,
                      icon: loadingOpts.icon,
                      text: loadingOpts.text
                    },
                    scopedSlots: loadingSlot
                      ? {
                          default: () => $xeTable.callSlot(loadingSlot, { $table: $xeTable, $grid: $xeGrid, $gantt: $xeGantt, loading: currLoading }, h)
                        }
                      : {}
                  })
                  : loadingSlot
                    ? h(
                      'div',
                      {
                        class: [
                          'vxe-loading--custom-wrapper',
                          {
                            'is--visible': currLoading
                          }
                        ]
                      },
                      $xeTable.callSlot(loadingSlot, { $table: $xeTable, $grid: $xeGrid, $gantt: $xeGantt, loading: currLoading }, h)
                    )
                    : renderEmptyElement($xeTable),
                /**
                 * 拖拽提示
                 */
                renderDragTip(h, this)
              ]
            )
          ]
        ),
        h(
          'div',
          {
            key: 'fpw',
            ref: 'refCustomContainerElem'
          },
          [
            h(
              'div',
              {
                ref: 'refCustomPopupToElem'
              },
              [
                /**
                 * 自定义列
                 */
                initStore.custom
                  ? h(TableCustomPanelComponent, {
                    key: 'cs',
                    ref: 'refTableCustom',
                    props: {
                      customStore
                    }
                  })
                  : renderEmptyElement($xeTable)
              ]
            )
          ]
        ),
        h(
          'div',
          {
            key: 'tpw'
          },
          [
            h(
              'div',
              {
                ref: 'refPopupWrapperElem'
              },
              [
                /**
                 * 筛选
                 */
                initStore.filter
                  ? h(TableFilterPanelComponent, {
                    key: 'tf',
                    ref: 'refTableFilter',
                    props: {
                      filterStore
                    }
                  })
                  : renderEmptyElement($xeTable),
                /**
                 * 快捷菜单
                 */
                isContentMenu
                  ? h(TableMenuPanelComponent, {
                    key: 'tm',
                    ref: 'refTableMenu'
                  })
                  : renderEmptyElement($xeTable)
              ]
            )
          ]
        ),
        /**
         * 导入
         */
        initStore.import && hasEnableConf(importConfig, importOpts)
          ? h(TableImportPanelComponent, {
            key: 'it',
            props: {
              defaultOptions: this.importParams,
              storeData: this.importStore
            }
          })
          : renderEmptyElement($xeTable),
        /**
         * 导出
         */
        initStore.export && (hasEnableConf(exportConfig, exportOpts) || hasEnableConf(printConfig, printOpts))
          ? h(TableExportPanelComponent, {
            key: 'et',
            props: {
              defaultOptions: this.exportParams,
              storeData: this.exportStore
            }
          })
          : renderEmptyElement($xeTable),
        h('div', {}, [
          /**
           * 提示相关
           * 后续可能废弃
           */
          VxeUITooltipComponent
            ? h(VxeUITooltipComponent, {
              key: 'ctp',
              ref: 'refCommTooltip',
              props: {
                theme: tableTipConfig.theme,
                isArrow: tableTipConfig.isArrow,
                enterable: tableTipConfig.enterable,
                enterDelay: tableTipConfig.enterDelay,
                leaveDelay: tableTipConfig.leaveDelay,
                width: tableTipConfig.width,
                height: tableTipConfig.height,
                minWidth: tableTipConfig.minWidth,
                minHeight: tableTipConfig.minHeight,
                maxWidth: tableTipConfig.maxWidth,
                maxHeight: tableTipConfig.maxHeight,
                placement: tableTipConfig.placement,
                appendTo: tableTipConfig.appendTo,
                zIndex: tableTipConfig.zIndex,
                defaultPlacement: tableTipConfig.defaultPlacement,
                popupClassName: tableTipConfig.popupClassName,
                useScrollbar: tableTipConfig.useScrollbar
              }
            })
            : renderEmptyElement($xeTable),
          /**
           * 工具提示
           */
          VxeUITooltipComponent
            ? h(VxeUITooltipComponent, {
              key: 'btp',
              ref: 'refTooltip',
              props: {
                theme: tableTipConfig.theme,
                isArrow: tableTipConfig.isArrow,
                enterable: tableTipConfig.enterable,
                enterDelay: tableTipConfig.enterDelay,
                leaveDelay: tableTipConfig.leaveDelay,
                useHtml: XEUtils.isBoolean(tableTipConfig.useHtml) ? tableTipConfig.useHtml : undefined,
                // 已废弃
                useHTML: XEUtils.isBoolean(tableTipConfig.useHTML) ? tableTipConfig.useHTML : undefined,
                width: tableTipConfig.width,
                height: tableTipConfig.height,
                minWidth: tableTipConfig.minWidth,
                minHeight: tableTipConfig.minHeight,
                maxWidth: tableTipConfig.maxWidth,
                maxHeight: tableTipConfig.maxHeight,
                placement: tableTipConfig.placement,
                appendTo: tableTipConfig.appendTo,
                zIndex: tableTipConfig.zIndex,
                defaultPlacement: tableTipConfig.defaultPlacement,
                popupClassName: tableTipConfig.popupClassName,
                useScrollbar: tableTipConfig.useScrollbar
              },
              scopedSlots: currTooltipSlot
                ? {
                    content: () => {
                      const { type, row, column, content: tooltipContent } = tooltipStore
                      if (currTooltipSlot) {
                        if (column && type === 'header') {
                          return h(
                            'div',
                            {
                              key: type
                            },
                            currTooltipSlot({ column, tooltipContent, $table: $xeTable, $grid: $xeGrid, $gantt: $xeGantt })
                          )
                        }
                        if (row && column && type === 'body') {
                          return h(
                            'div',
                            {
                              key: type
                            },
                            currTooltipSlot({ row, column, tooltipContent, $table: $xeTable, $grid: $xeGrid, $gantt: $xeGantt })
                          )
                        }
                        if (row && column && type === 'footer') {
                          return h(
                            'div',
                            {
                              key: type
                            },
                            currTooltipSlot({ row, column, tooltipContent, $table: $xeTable, $grid: $xeGrid, $gantt: $xeGantt })
                          )
                        }
                      }
                      return renderEmptyElement($xeTable)
                    }
                  }
                : {}
            })
            : renderEmptyElement($xeTable),
          /**
           * 校验提示
           * 后续可能废弃
           */
          VxeUITooltipComponent && this.editRules && validOpts.showErrorMessage && (validOpts.message === 'default' ? !height : validOpts.message === 'tooltip')
            ? h(VxeUITooltipComponent, {
              key: 'vtp',
              ref: 'refValidTooltip',
              class: [
                {
                  'old-cell-valid': editRules && getConfig().cellVaildMode === 'obsolete'
                },
                'vxe-table--valid-error'
              ],
              props: {
                theme: validTipConfig.theme,
                enterable: validTipConfig.enterable,
                enterDelay: validTipConfig.enterDelay,
                leaveDelay: validTipConfig.leaveDelay,
                useScrollbar: validTipConfig.useScrollbar
              }
            })
            : renderEmptyElement($xeTable)
        ])
      ]
    )
  },
  methods
} as any
