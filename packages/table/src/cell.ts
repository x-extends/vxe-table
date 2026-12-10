import { CreateElement, VNode } from 'vue'
import XEUtils from 'xe-utils'
import { VxeUI } from '@vxe-ui/core'
import { getFuncText, isEnableConf, formatText, eqEmptyValue } from '../../ui/src/utils'
import { updateCellTitle } from '../../ui/src/dom'
import { createColumn, getRowid } from './util'
import { getSlotVNs } from '../../ui/src/vn'

import type { VxeTableDefines, VxeTableConstructor, VxeTablePrivateMethods, VxeComponentSlotType, TableReactData, TableInternalData } from '../../../types'

const { getConfig, getI18n, getIcon, renderer, renderEmptyElement } = VxeUI

function renderTitlePrefixIcon(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
  const { $table, column } = params
  const titlePrefix = column.titlePrefix || column.titleHelp
  if (titlePrefix) {
    return h(
      'i',
      {
        class: ['vxe-cell-title-prefix-icon', titlePrefix.iconStatus ? `theme--${titlePrefix.iconStatus}` : ''],
        on: {
          mouseenter(evnt: any) {
            $table.triggerHeaderTitleEvent(evnt, titlePrefix, params)
          },
          mouseleave(evnt: any) {
            $table.handleTargetLeaveEvent(evnt)
          }
        }
      },
      [
        h('i', {
          class: titlePrefix.icon || getIcon().TABLE_TITLE_PREFIX
        })
      ]
    )
  }
  return renderEmptyElement($table)
}

function renderTitleSuffixIcon(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
  const { $table, column } = params
  const titleSuffix = column.titleSuffix
  if (titleSuffix) {
    return h(
      'i',
      {
        class: ['vxe-cell-title-suffix-icon', titleSuffix.iconStatus ? `theme--${titleSuffix.iconStatus}` : ''],
        on: {
          mouseenter(evnt: any) {
            $table.triggerHeaderTitleEvent(evnt, titleSuffix, params)
          },
          mouseleave(evnt: any) {
            $table.handleTargetLeaveEvent(evnt)
          }
        }
      },
      [
        h('i', {
          class: titleSuffix.icon || getIcon().TABLE_TITLE_SUFFIX
        })
      ]
    )
  }
  return renderEmptyElement($table)
}

function renderCellDragIcon(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
  const { $table } = params
  const tableSlots = $table.$scopedSlots
  const tableProps = $table
  const { dragConfig } = tableProps
  const rowDragOpts = $table.computeRowDragOpts
  const { icon, trigger, disabledMethod } = rowDragOpts
  const rDisabledMethod = disabledMethod || (dragConfig ? dragConfig.rowDisabledMethod : null)
  const isDisabled = rDisabledMethod && rDisabledMethod(params)
  const rowDragIconSlot = tableSlots.rowDragIcon || tableSlots['row-drag-icon']
  const ons: Record<string, any> = {}
  if (trigger !== 'cell') {
    ons.mousedown = (evnt: MouseEvent) => {
      if (!isDisabled) {
        $table.handleCellDragMousedownEvent(evnt, params)
      }
    }
    ons.mouseup = $table.handleCellDragMouseupEvent
  }
  return h(
    'span',
    {
      key: 'dg',
      class: [
        'vxe-cell--drag-handle',
        {
          'is--disabled': isDisabled
        }
      ],
      on: ons
    },
    rowDragIconSlot
      ? $table.callSlot(rowDragIconSlot as any, params, h)
      : [
          h('i', {
            class: icon || (dragConfig ? dragConfig.rowIcon : '') || getIcon().TABLE_DRAG_ROW
          })
        ]
  )
}

function renderCellBaseVNs(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }, content: VxeComponentSlotType | VxeComponentSlotType[]) {
  const { $table, column, level } = params
  const { dragSort } = column
  const tableProps = $table
  const { treeConfig, dragConfig } = tableProps
  const rowOpts = $table.computeRowOpts
  const rowDragOpts = $table.computeRowDragOpts
  const treeOpts = $table.computeTreeOpts
  const { showIcon, isPeerDrag, isCrossDrag, visibleMethod } = rowDragOpts
  const rVisibleMethod = visibleMethod || (dragConfig ? dragConfig.rowVisibleMethod : null)
  const vns: VxeComponentSlotType[] = []
  if (dragSort && rowOpts.drag && (showIcon || (dragConfig ? dragConfig.showRowIcon : false)) && (!rVisibleMethod || rVisibleMethod(params))) {
    if (treeConfig) {
      if (treeOpts.transform && (isPeerDrag || isCrossDrag || !level)) {
        vns.unshift(renderCellDragIcon(h, params))
      }
    } else {
      vns.unshift(renderCellDragIcon(h, params))
    }
  }
  return vns.concat(XEUtils.isArray(content) ? content : [content])
}

function renderHeaderCellDragIcon(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
  const { $table, column } = params
  const tableSlots = $table.$scopedSlots
  const { slots } = column
  const columnOpts = $table.computeColumnOpts
  const columnDragOpts = $table.computeColumnDragOpts
  const { showIcon, icon, trigger, isPeerDrag, isCrossDrag, visibleMethod, disabledMethod } = columnDragOpts
  if (columnOpts.drag && showIcon && (!visibleMethod || visibleMethod(params))) {
    if (!column.fixed && (isPeerDrag || isCrossDrag || !column.parentId)) {
      const isDisabled = disabledMethod && disabledMethod(params)
      const columnDragIconSlot = (slots ? slots.columnDragIcon || slots['column-drag-icon'] : null) || tableSlots.columnDragIcon || tableSlots['column-drag-icon']
      const ons: Record<string, any> = {}
      if (trigger !== 'cell') {
        ons.mousedown = (evnt: MouseEvent) => {
          if (!isDisabled) {
            $table.handleHeaderCellDragMousedownEvent(evnt, params)
          }
        }
        ons.mouseup = $table.handleHeaderCellDragMouseupEvent
      }
      return h(
        'span',
        {
          key: 'dg',
          class: [
            'vxe-cell--drag-handle',
            {
              'is--disabled': isDisabled
            }
          ],
          on: ons
        },
        columnDragIconSlot
          ? $table.callSlot(columnDragIconSlot as any, params, h)
          : [
              h('i', {
                class: icon || getIcon().TABLE_DRAG_COLUMN
              })
            ]
      )
    }
  }
  return renderEmptyElement($table)
}

function renderHeaderCellBaseVNs(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }, content: VNode | VNode[]) {
  const vns = [renderTitlePrefixIcon(h, params), renderHeaderCellDragIcon(h, params), ...(XEUtils.isArray(content) ? content : [content]), renderTitleSuffixIcon(h, params)]
  return vns
}

function getRenderDefaultColumnTitle(h: CreateElement, column: VxeTableDefines.ColumnInfo, content: VxeComponentSlotType | VxeComponentSlotType[]) {
  if (column.type === 'html' && XEUtils.isString(content)) {
    return h('span', {
      key: 'ch',
      domProps: {
        innerHTML: content
      }
    })
  }
  return h(
    'span',
    {
      key: 'ct'
    },
    getSlotVNs(content)
  )
}

function renderTitleContent(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }, content: VxeComponentSlotType | VxeComponentSlotType[]) {
  const { $table, column } = params
  const tableProps = $table
  const tableReactData = $table as unknown as TableReactData
  const { showHeaderOverflow: allColumnHeaderOverflow } = tableProps
  const { isRowGroupStatus } = tableReactData
  const { showHeaderOverflow, slots } = column
  const titleSlot = slots ? slots.title : null
  const headerTooltipOpts = $table.computeHeaderTooltipOpts
  const showAllTip = headerTooltipOpts.showAll
  const headOverflow = XEUtils.eqNull(showHeaderOverflow) ? allColumnHeaderOverflow : showHeaderOverflow
  const showTitle = (headOverflow === true ? headerTooltipOpts.mode : headOverflow) === 'title'
  const showTooltip = (headOverflow === true ? headerTooltipOpts.mode : headOverflow) === 'tooltip'
  const ons: Record<string, any> = {}
  if (showTitle || showTooltip || showAllTip) {
    ons.mouseenter = (evnt: MouseEvent) => {
      if (tableReactData.isDragResize) {
        return
      }
      if (showTitle) {
        updateCellTitle(evnt.currentTarget, column)
      } else if (showTooltip || showAllTip) {
        $table.triggerHeaderTooltipEvent(evnt, params)
      }
    }
  }
  if (showTooltip || showAllTip) {
    ons.mouseleave = (evnt: any) => {
      if (tableReactData.isDragResize) {
        return
      }
      if (showTooltip || showAllTip) {
        $table.handleTargetLeaveEvent(evnt)
      }
    }
  }
  const titleVN = getRenderDefaultColumnTitle(h, column, content)
  return [
    h(
      'span',
      {
        class: 'vxe-cell--title',
        on: ons
      },
      isRowGroupStatus && column.aggFunc && $table.getPivotTableAggregateRenderColTitles ? $table.getPivotTableAggregateRenderColTitles(h, column, titleVN) : titleSlot ? $table.callSlot(titleSlot, params, h) : [titleVN]
    )
  ]
}

function getFooterContent(h: CreateElement, params: VxeTableDefines.CellRenderFooterParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
  const { $table, column, row } = params
  const tableProps = $table
  const { editConfig } = tableProps
  const { slots, editRender, cellRender } = column
  const footerSlot = slots ? slots.footer : null
  if (footerSlot) {
    return $table.callSlot(footerSlot, params, h)
  }
  const isEnableEdit = editConfig && isEnableConf(editConfig)
  const editRenderOpts = isEnableEdit && isEnableConf(editRender) ? editRender : null
  const cellRenderOpts = isEnableConf(cellRender) ? cellRender : null
  const renderOpts = editRenderOpts || cellRenderOpts
  const itemValue = $table.getFooterCellLabel(row, column)
  if (renderOpts) {
    const rendererOpts = $table.computeRendererOpts
    const compConf = renderOpts.name ? rendererOpts[renderOpts.name] || renderer.get(renderOpts.name) : null
    const rtFooter = compConf ? compConf.renderTableFooter || compConf.renderFooter : null
    if (rtFooter) {
      const footParams = Object.assign(params, {
        cellValue: itemValue,
        itemValue
      })
      return getSlotVNs(rtFooter.call($table, h, renderOpts, footParams))
    }
  }
  return [formatText(itemValue, 1)]
}

function getDefaultCellLabel(params: VxeTableDefines.CellRenderBodyParams) {
  const { $table, row, column } = params
  return formatText($table.getCellLabel(row, column), 1)
}

function renderCellHandle(
  h: CreateElement,
  params: VxeTableDefines.CellRenderBodyParams & {
    $table: VxeTableConstructor & VxeTablePrivateMethods
  }
) {
  const { column, row, $table } = params
  const tableProps = $table
  const tableReactData = $table as unknown as TableReactData
  const { editConfig } = tableProps
  const { isRowGroupStatus } = tableReactData
  const { type, treeNode, rowGroupNode, editRender } = column
  const aggregateOpts = $table.computeAggregateOpts
  const { mode } = aggregateOpts
  const checkboxOpts = $table.computeCheckboxOpts
  const editOpts = $table.computeEditOpts
  const isDeepCell = treeNode || (isRowGroupStatus && (mode === 'column' ? column.field === row.groupField : rowGroupNode))
  switch (type) {
    case 'seq':
      return isDeepCell ? Cell.renderDeepIndexCell(h, params) : Cell.renderSeqCell(h, params)
    case 'radio':
      return isDeepCell ? Cell.renderDeepRadioCell(h, params) : Cell.renderRadioCell(h, params)
    case 'checkbox':
      return checkboxOpts.checkField ? (isDeepCell ? Cell.renderDeepSelectionCellByProp(h, params) : Cell.renderCheckboxCellByProp(h, params)) : isDeepCell ? Cell.renderDeepSelectionCell(h, params) : Cell.renderCheckboxCell(h, params)
    case 'expand':
      return Cell.renderExpandCell(h, params)
    case 'html':
      return isDeepCell ? Cell.renderDeepHTMLCell(h, params) : Cell.renderHTMLCell(h, params)
  }
  const isEnableEdit = editConfig && isEnableConf(editConfig)
  const editRenderOpts = isEnableEdit && isEnableConf(editRender) ? editRender : null
  if (editRenderOpts) {
    return editOpts.mode === 'cell' ? (isDeepCell ? Cell.renderDeepCellEdit(h, params) : Cell.renderCellEdit(h, params)) : isDeepCell ? Cell.renderDeepRowEdit(h, params) : Cell.renderRowEdit(h, params)
  }
  return isDeepCell ? Cell.renderDeepCell(h, params) : Cell.renderDefaultCell(h, params)
}

function renderHeaderHandle(
  h: CreateElement,
  params: VxeTableDefines.CellRenderHeaderParams & {
    $table: VxeTableConstructor & VxeTablePrivateMethods
  }
) {
  const { column, $table } = params
  const tableProps = $table
  const { editConfig } = tableProps
  const { type, filters, sortable, editRender, slots } = column

  // 兼容已废弃方式
  if (getConfig().tableHeadeSlotToTitleSlot !== 'obsolete') {
    const headerSlot = slots ? slots.header : null
    if (headerSlot) {
      return renderTitleContent(h, params, $table.callSlot(headerSlot, params, h))
    }
  }

  switch (type) {
    case 'seq':
      return Cell.renderSeqHeader(h, params)
    case 'radio':
      return Cell.renderRadioHeader(h, params)
    case 'checkbox':
      return Cell.renderCheckboxHeader(h, params)
    case 'html':
      if (filters && sortable) {
        return Cell.renderSortAndFilterHeader(h, params)
      } else if (sortable) {
        return Cell.renderSortHeader(h, params)
      } else if (filters) {
        return Cell.renderFilterHeader(h, params)
      }
      break
  }
  const isEnableEdit = editConfig && isEnableConf(editConfig)
  const editRenderOpts = isEnableEdit && isEnableConf(editRender) ? editRender : null
  if (editRenderOpts) {
    return Cell.renderEditHeader(h, params)
  } else if (filters && sortable) {
    return Cell.renderSortAndFilterHeader(h, params)
  } else if (sortable) {
    return Cell.renderSortHeader(h, params)
  } else if (filters) {
    return Cell.renderFilterHeader(h, params)
  }
  return Cell.renderDefaultHeader(h, params)
}

function renderFooterHandle(
  h: CreateElement,
  params: VxeTableDefines.CellRenderFooterParams & {
    $table: VxeTableConstructor & VxeTablePrivateMethods
  }
) {
  return Cell.renderDefaultFooter(h, params)
}

export const Cell = {
  createColumn($xeTable: VxeTableConstructor & VxeTablePrivateMethods, columnOpts: VxeTableDefines.ColumnOptions | VxeTableDefines.ColumnInfo) {
    const { type } = columnOpts
    const renConfs: any = {
      renderHeader: renderHeaderHandle,
      renderCell: renderCellHandle,
      renderFooter: renderFooterHandle
    }
    if (type === 'expand') {
      renConfs.renderData = Cell.renderExpandData
    }
    return createColumn($xeTable, columnOpts, renConfs)
  },
  /**
   * 列头标题
   */
  renderHeaderTitle(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, column } = params
    const tableProps = $table
    const { editConfig } = tableProps
    const { slots, editRender, cellRender } = column
    const isEnableEdit = editConfig && isEnableConf(editConfig)
    const editRenderOpts = isEnableEdit && isEnableConf(editRender) ? editRender : null
    const cellRenderOpts = isEnableConf(cellRender) ? cellRender : null
    const renderOpts = editRenderOpts || cellRenderOpts

    // 兼容已废弃方式
    if (getConfig().tableHeadeSlotToTitleSlot === 'obsolete') {
      const headerSlot = slots ? slots.header : null
      if (headerSlot) {
        return renderTitleContent(h, params, $table.callSlot(headerSlot, params, h))
      }
    }

    if (renderOpts) {
      const rendererOpts = $table.computeRendererOpts
      const compConf = renderOpts.name ? rendererOpts[renderOpts.name] || renderer.get(renderOpts.name) : null
      const rtHeader = compConf ? compConf.renderTableHeader || compConf.renderHeader : null
      if (rtHeader) {
        return getSlotVNs(renderTitleContent(h, params, rtHeader.call($table, h, renderOpts, params))) as VNode[]
      }
    }
    return renderTitleContent(h, params, $table.getHeaderCellLabel(column))
  },
  renderDefaultHeader(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    return renderHeaderCellBaseVNs(h, params, Cell.renderHeaderTitle(h, params))
  },
  renderDefaultCell(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, row, column } = params
    const tableProps = $table
    const tableReactData = $table as unknown as TableReactData
    const tableInternalData = $table as unknown as TableInternalData
    const { isRowGroupStatus } = tableReactData
    const { editConfig } = tableProps
    const { field, slots, editRender, cellRender, rowGroupNode, aggFunc } = column
    const isEnableEdit = editConfig && isEnableConf(editConfig)
    const editRenderOpts = isEnableEdit && isEnableConf(editRender) ? editRender : null
    const cellRenderOpts = isEnableConf(cellRender) ? cellRender : null
    const defaultSlot = slots ? slots.default : null
    const gcSlot = slots ? slots.groupContent || slots['group-content'] : null
    const gvSlot = slots ? slots.groupValues || slots['group-values'] : null
    let cellValue: string | number | null = ''
    if (isRowGroupStatus && field && row.isAggregate) {
      const aggRow: VxeTableDefines.AggregateRowInfo = row
      const { fullColumnFieldData } = tableInternalData
      const aggregateOpts = $table.computeAggregateOpts
      const { mode, showTotal, totalMethod, countFields, contentMethod, formatValuesMethod, mapChildrenField } = aggregateOpts
      const aggData = aggRow.aggData
      const currAggData = aggData ? aggData[field] : null
      const groupField = aggRow.groupField
      const groupContent = aggRow.groupContent
      const childList = mapChildrenField ? aggRow[mapChildrenField] || [] : []
      const childCount = aggRow.childCount
      const colRest = fullColumnFieldData[groupField] || {}
      const ctParams = {
        $table,
        groupField,
        groupColumn: (colRest ? colRest.column : null) as VxeTableDefines.ColumnInfo,
        column,
        groupValue: groupContent,
        childList,
        childCount,
        aggValue: null as any,

        /**
         * 已废弃
         * @deprecated
         */
        children: childList,
        /**
         * 已废弃
         * @deprecated
         */
        totalValue: childCount
      }
      if (mode === 'column' ? field === aggRow.groupField : rowGroupNode) {
        cellValue = groupContent
        if (contentMethod) {
          cellValue = `${contentMethod(ctParams)}`
        }
        if (showTotal) {
          cellValue = getI18n('vxe.table.rowGroupContentTotal', [cellValue, totalMethod ? totalMethod(ctParams) : childCount, childCount])
        }
        if (gcSlot) {
          return renderCellBaseVNs(h, params, $table.callSlot(gcSlot, Object.assign({ groupField, groupContent, childList, childCount }, params), h))
        }
      } else if ($table.getPivotTableAggregateCellAggValue) {
        cellValue = $table.getPivotTableAggregateCellAggValue(params)
        ctParams.aggValue = cellValue
        if (gvSlot) {
          return renderCellBaseVNs(h, params, $table.callSlot(gvSlot, Object.assign({ groupField, groupContent, childList, childCount }, params, ctParams), h))
        }
      } else if (aggFunc === true || (countFields && countFields.includes(field))) {
        cellValue = currAggData ? currAggData.value : childCount
        ctParams.aggValue = cellValue
        if (formatValuesMethod) {
          cellValue = formatValuesMethod(ctParams)
        }
        if (gvSlot) {
          return renderCellBaseVNs(h, params, $table.callSlot(gvSlot, Object.assign({ groupField, groupContent, childList, childCount }, params, ctParams), h))
        }
      }
    } else {
      if (defaultSlot) {
        return renderCellBaseVNs(h, params, $table.callSlot(defaultSlot, params, h))
      }
      const rendererOpts = $table.computeRendererOpts
      // 如果是编辑模式-查看：slot default > formatter > cellRender.renderTableDefault > editRender.renderTableCell > editRender.renderTableDefault > cellRender.tableCellFormatter > editRender.tableCellFormatter > field
      // 如果是查看表格：slot default > formatter > cellRender。renderTableDefault > cellRender.tableCellFormatter > field
      const cellCompConf = cellRenderOpts && cellRenderOpts.name ? rendererOpts[cellRenderOpts.name] || renderer.get(cellRenderOpts.name) : null
      if (cellRenderOpts) {
        const cellDefaultRenderFn = cellCompConf ? cellCompConf.renderTableDefault || cellCompConf.renderDefault : null
        if (cellDefaultRenderFn && cellRenderOpts) {
          return renderCellBaseVNs(h, params, getSlotVNs(cellDefaultRenderFn(h, cellRenderOpts, Object.assign({ $type: editRenderOpts ? 'edit' : 'cell' }, params))))
        }
      }
      if (editRenderOpts) {
        const editCompConf = editRenderOpts && editRenderOpts.name ? rendererOpts[editRenderOpts.name] || renderer.get(editRenderOpts.name) : null
        const editCellRenderFn = editCompConf ? editCompConf.renderTableCell || editCompConf.renderCell || editCompConf.renderTableDefault || editCompConf.renderDefault : null
        if (editCellRenderFn) {
          return renderCellBaseVNs(h, params, getSlotVNs(editCellRenderFn(h, editRenderOpts, Object.assign({ $type: editRenderOpts ? 'edit' : 'cell' }, params))))
        }
      }
      cellValue = $table.getCellLabel(row, column)
    }
    const cellPlaceholder = editRenderOpts ? editRenderOpts.placeholder : ''
    return renderCellBaseVNs(h, params, [
      h(
        'span',
        {
          class: 'vxe-cell--label'
        },
        [
          // 如果设置占位符
          editRenderOpts && eqEmptyValue(cellValue)
            ? h(
              'span',
              {
                class: 'vxe-cell--placeholder'
              },
              formatText(getFuncText(cellPlaceholder), 1)
            )
            : h('span', formatText(cellValue, 1))
        ]
      )
    ])
  },
  renderDeepCell(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    return Cell.renderDeepNodeBtn(h, params, Cell.renderDefaultCell(h, params))
  },
  renderDefaultFooter(h: CreateElement, params: VxeTableDefines.CellRenderFooterParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    return getFooterContent(h, params)
  },

  /**
   * 行分组
   */
  renderRowGroupBtn(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }, cellVNodes: VxeComponentSlotType[]) {
    const { $table } = params
    const tableReactData = $table as unknown as TableReactData
    const tableInternalData = $table as unknown as TableInternalData
    const { row, level } = params
    const { rowGroupExpandedFlag } = tableReactData
    const { rowGroupExpandedMaps } = tableInternalData
    const aggregateOpts = $table.computeAggregateOpts
    const { mode, padding, showIcon, iconOpen, iconClose } = aggregateOpts
    const rowid = getRowid($table, row)
    const isExpand = !!rowGroupExpandedFlag && !!rowGroupExpandedMaps.has(rowid)
    return h(
      'div',
      {
        class: [
          'vxe-row-group--tree-node',
          {
            'is--expanded': isExpand
          }
        ],
        style:
          mode !== 'column' && padding
            ? {
                paddingLeft: `calc(${level} * var(--vxe-ui-table-row-group-tree-node-indent))`
              }
            : undefined
      },
      [
        showIcon && row.isAggregate
          ? h(
            'span',
            {
              class: 'vxe-row-group--node-btn',
              on: {
                click(evnt: MouseEvent) {
                  $table.triggerRowGroupExpandEvent(evnt, params)
                }
              }
            },
            [
              h('i', {
                class: isExpand ? iconOpen || getIcon().TABLE_ROW_GROUP_OPEN : iconClose || getIcon().TABLE_ROW_GROUP_CLOSE
              })
            ]
          )
          : renderEmptyElement($table),
        h(
          'div',
          {
            class: 'vxe-row-group-cell'
          },
          cellVNodes
        )
      ]
    )
  },
  /**
   * 树
   */
  renderTreeNodeBtn(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }, cellVNodes: VxeComponentSlotType[]) {
    const { $table, isHidden } = params
    const tableReactData = $table as unknown as TableReactData
    const tableInternalData = $table as unknown as TableInternalData
    const { treeExpandedFlag, updateLazyLoadFlag } = tableReactData
    const { fullAllDataRowIdData, treeExpandedMaps, treeExpandLazyLoadedMaps } = tableInternalData
    const treeOpts = $table.computeTreeOpts
    const { row, column, level } = params
    const { slots } = column
    const { padding, lazy, trigger, visibleMethod, iconLoaded, showIcon, iconOpen, iconClose } = treeOpts
    const childrenField = treeOpts.children || treeOpts.childrenField
    const hasChildField = treeOpts.hasChild || treeOpts.hasChildField
    const rowChilds = row[childrenField]
    const isExistChild = rowChilds && rowChilds.length
    const iconSlot = slots ? slots.icon : null
    let hasLazyChilds = false
    let isActive = false
    let isLazyLoading = false
    let isLazyLoaded = false
    const ons: Record<string, any> = {}
    if (iconSlot) {
      return $table.callSlot(iconSlot, params, h)
    }
    if (!isHidden) {
      const rowid = getRowid($table, row)
      isActive = !!treeExpandedFlag && !!treeExpandedMaps[rowid]
      if (lazy) {
        const rest = fullAllDataRowIdData[rowid]
        isLazyLoading = !!(updateLazyLoadFlag && treeExpandLazyLoadedMaps.has(rowid))
        hasLazyChilds = row[hasChildField]
        isLazyLoaded = !!rest.treeLoaded
      }
    }
    if (!trigger || trigger === 'default') {
      ons.click = (evnt: MouseEvent) => {
        $table.triggerTreeExpandEvent(evnt, params)
      }
    }
    return [
      h(
        'div',
        {
          class: [
            'vxe-cell--tree-node',
            {
              'is--active': isActive
            }
          ],
          style: padding
            ? {
                paddingLeft: `calc(${level} * var(--vxe-ui-table-current-tree-node-indent))`
              }
            : undefined
        },
        [
          showIcon && (lazy ? (isLazyLoaded ? isExistChild : isExistChild || hasLazyChilds) : isExistChild) && (!visibleMethod || visibleMethod(params))
            ? [
                h(
                  'div',
                  {
                    class: 'vxe-cell--tree-btn',
                    on: ons
                  },
                  [
                    h('i', {
                      class: isLazyLoading ? iconLoaded || getIcon().TABLE_TREE_LOADED : isActive ? iconOpen || getIcon().TABLE_TREE_OPEN : iconClose || getIcon().TABLE_TREE_CLOSE
                    })
                  ]
                )
              ]
            : null,
          h(
            'div',
            {
              class: 'vxe-tree-cell'
            },
            cellVNodes
          )
        ]
      )
    ]
  },
  /**
   * 层级节点。
   * 行分组、树结构
   */
  renderDeepNodeBtn(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }, cellVNodes: VxeComponentSlotType[]) {
    const { $table, row, column } = params
    const { rowGroupNode } = column
    const tableReactData = $table as unknown as TableReactData
    const { rowGroupList } = tableReactData
    if (rowGroupList.length) {
      const aggregateOpts = $table.computeAggregateOpts
      const { mode } = aggregateOpts
      if (mode === 'column') {
        if (row.groupField && column.field === row.groupField) {
          return [Cell.renderRowGroupBtn(h, params, cellVNodes)]
        }
        return cellVNodes
      } else if (rowGroupNode) {
        return [Cell.renderRowGroupBtn(h, params, cellVNodes)]
      }
    }
    return [Cell.renderTreeNodeBtn(h, params, cellVNodes)]
  },

  /**
   * 序号
   */
  renderSeqHeader(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, column } = params

    // 兼容已废弃方式
    if (getConfig().tableHeadeSlotToTitleSlot === 'obsolete') {
      const { slots } = column
      const headerSlot = slots ? slots.header : null
      return renderHeaderCellBaseVNs(h, params, renderTitleContent(h, params, headerSlot ? $table.callSlot(headerSlot, params, h) : $table.getHeaderCellLabel(column)))
    }

    return renderHeaderCellBaseVNs(h, params, renderTitleContent(h, params, $table.getHeaderCellLabel(column)))
  },
  renderSeqCell(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, column } = params
    const tableProps = $table
    const { treeConfig } = tableProps
    const seqOpts = $table.computeSeqOpts
    const { slots } = column
    if (slots && slots.default) {
      return renderCellBaseVNs(h, params, $table.callSlot(slots.default, params, h))
    }
    const { seq } = params
    const seqMd = seqOpts.seqMethod
    return renderCellBaseVNs(h, params, [h('span', `${formatText(seqMd ? seqMd(params) : treeConfig ? seq : (seqOpts.startIndex || 0) + (seq as number), 1)}`)])
  },
  renderDeepIndexCell(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    return Cell.renderDeepNodeBtn(h, params, Cell.renderSeqCell(h, params))
  },

  /**
   * 单选
   */
  renderRadioHeader(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, column } = params
    const { slots } = column
    const titleSlot = slots ? slots.title : null

    // 兼容已废弃方式
    if (getConfig().tableHeadeSlotToTitleSlot === 'obsolete') {
      const headerSlot = slots ? slots.header : null
      return renderHeaderCellBaseVNs(
        h,
        params,
        renderTitleContent(
          h,
          params,
          headerSlot
            ? $table.callSlot(headerSlot, params, h)
            : [
                h(
                  'span',
                  {
                    class: 'vxe-radio--label'
                  },
                  titleSlot ? $table.callSlot(titleSlot, params, h) : $table.getHeaderCellLabel(column)
                )
              ]
        )
      )
    }

    return renderHeaderCellBaseVNs(
      h,
      params,
      renderTitleContent(h, params, [
        h(
          'span',
          {
            class: 'vxe-radio--label'
          },
          titleSlot ? $table.callSlot(titleSlot, params, h) : $table.getHeaderCellLabel(column)
        )
      ])
    )
  },
  renderRadioCell(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, column, isHidden, rowid } = params
    const tableReactData = $table as unknown as TableReactData
    const { selectRadioRowId } = tableReactData
    const radioOpts = $table.computeRadioOpts
    const { slots } = column
    const { labelField, checkMethod, visibleMethod } = radioOpts
    const { row } = params
    const defaultSlot = slots ? slots.default : null
    const radioSlot = slots ? slots.radio : null
    const isChecked = rowid === selectRadioRowId
    const isVisible = !visibleMethod || visibleMethod({ $table, row })
    let isDisabled = !!checkMethod
    let on: any
    if (!isHidden) {
      on = {
        click(evnt: any) {
          if (!isDisabled && isVisible) {
            $table.triggerRadioRowEvent(evnt, params)
          }
        }
      }
      if (checkMethod) {
        isDisabled = !checkMethod({ $table, row })
      }
    }

    const radioParams = params
    radioParams.checked = isChecked
    radioParams.disabled = isDisabled
    radioParams.visible = isVisible

    if (radioSlot) {
      return renderCellBaseVNs(h, params, $table.callSlot(radioSlot, radioParams, h))
    }
    const radioVNs = []
    if (isVisible) {
      radioVNs.push(
        h('span', {
          class: ['vxe-radio--icon', isChecked ? getIcon().TABLE_RADIO_CHECKED : isDisabled ? getIcon().TABLE_RADIO_DISABLED_UNCHECKED : getIcon().TABLE_RADIO_UNCHECKED]
        })
      )
    }
    if (defaultSlot || labelField) {
      radioVNs.push(
        h(
          'span',
          {
            class: 'vxe-radio--label'
          },
          defaultSlot ? $table.callSlot(defaultSlot, radioParams, h) : XEUtils.get(row, labelField)
        )
      )
    }
    return renderCellBaseVNs(h, params, [
      h(
        'span',
        {
          class: [
            'vxe-cell--radio',
            {
              'is--checked': isChecked,
              'is--disabled': isDisabled
            }
          ],
          on
        },
        radioVNs
      )
    ])
  },
  renderDeepRadioCell(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    return Cell.renderDeepNodeBtn(h, params, Cell.renderRadioCell(h, params))
  },

  /**
   * 多选
   */
  renderCheckboxHeader(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, column, isHidden } = params
    const tableReactData = $table as unknown as TableReactData
    const { isAllSelected: isAllCheckboxSelected, isIndeterminate: isAllCheckboxIndeterminate } = tableReactData
    const isAllCheckboxDisabled = $table.computeIsAllCheckboxDisabled
    const { slots } = column
    const titleSlot = slots ? slots.title : null
    const checkboxOpts = $table.computeCheckboxOpts
    const { checkStrictly, showHeader, headerTitle } = checkboxOpts
    const colTitle = $table.getHeaderCellLabel(column)
    const ons: Record<string, any> = {}
    if (!isHidden) {
      ons.click = (evnt: MouseEvent) => {
        if (!isAllCheckboxDisabled) {
          $table.triggerCheckAllEvent(evnt, !isAllCheckboxSelected)
        }
      }
    }

    const checkboxParams = params
    checkboxParams.checked = isAllCheckboxSelected
    checkboxParams.disabled = isAllCheckboxDisabled
    checkboxParams.indeterminate = isAllCheckboxIndeterminate

    // 兼容已废弃方式
    if (getConfig().tableHeadeSlotToTitleSlot === 'obsolete') {
      const headerSlot = slots ? slots.header : null
      if (headerSlot) {
        return renderHeaderCellBaseVNs(h, params, renderTitleContent(h, checkboxParams, $table.callSlot(headerSlot, checkboxParams, h)))
      }
    }

    if (checkStrictly ? !showHeader : showHeader === false) {
      return renderHeaderCellBaseVNs(
        h,
        params,
        renderTitleContent(h, checkboxParams, [
          h(
            'span',
            {
              class: 'vxe-checkbox--label'
            },
            titleSlot ? $table.callSlot(titleSlot, checkboxParams, h) : colTitle
          )
        ])
      )
    }
    return renderHeaderCellBaseVNs(
      h,
      params,
      renderTitleContent(h, checkboxParams, [
        h(
          'span',
          {
            class: [
              'vxe-cell--checkbox',
              {
                'is--checked': isAllCheckboxSelected,
                'is--disabled': isAllCheckboxDisabled,
                'is--indeterminate': isAllCheckboxIndeterminate
              }
            ],
            attrs: {
              title: XEUtils.eqNull(headerTitle) ? getI18n('vxe.table.allTitle') : `${headerTitle || ''}`
            },
            on: ons
          },
          [
            h('span', {
              class: ['vxe-checkbox--icon', isAllCheckboxIndeterminate ? getIcon().TABLE_CHECKBOX_INDETERMINATE : isAllCheckboxSelected ? getIcon().TABLE_CHECKBOX_CHECKED : isAllCheckboxDisabled ? getIcon().TABLE_CHECKBOX_DISABLED_UNCHECKED : getIcon().TABLE_CHECKBOX_UNCHECKED]
            })
          ].concat(
            titleSlot || colTitle
              ? [
                  h(
                    'span',
                    {
                      class: 'vxe-checkbox--label'
                    },
                    titleSlot ? $table.callSlot(titleSlot, checkboxParams, h) : colTitle
                  )
                ]
              : []
          )
        )
      ])
    )
  },
  renderCheckboxCell(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, row, column, isHidden } = params
    const tableProps = $table
    const tableReactData = $table as unknown as TableReactData
    const tableInternalData = $table as unknown as TableInternalData
    const { treeConfig } = tableProps
    const { updateCheckboxFlag, isRowGroupStatus } = tableReactData
    const { selectCheckboxMaps, treeIndeterminateRowMaps } = tableInternalData
    const aggregateOpts = $table.computeAggregateOpts
    const { mapChildrenField } = aggregateOpts
    const checkboxOpts = $table.computeCheckboxOpts
    const { labelField, checkMethod, visibleMethod } = checkboxOpts
    const { slots } = column
    const defaultSlot = slots ? slots.default : null
    const checkboxSlot = slots ? slots.checkbox : null
    let indeterminate = false
    let isChecked = false
    let isVisible = true
    let isDisabled = false
    if (!isHidden) {
      const rowid = getRowid($table, row)
      isChecked = !!updateCheckboxFlag && !!selectCheckboxMaps.get(rowid)
      if (checkMethod && isRowGroupStatus && $table.isAggregateRecord(row)) {
        const childList: any[] = row[mapChildrenField || '']
        if (!childList || !childList.length || childList.every((item) => !checkMethod({ $table, row: item }))) {
          isDisabled = true
        }
      } else {
        isVisible = !visibleMethod || visibleMethod({ $table, row })
        isDisabled = checkMethod ? !checkMethod({ $table, row }) : !!checkMethod
      }
      if (treeConfig || isRowGroupStatus) {
        indeterminate = !!treeIndeterminateRowMaps.has(rowid)
      }
    }
    const checkboxParams = { ...params, checked: isChecked, disabled: isDisabled, visible: isVisible, indeterminate }
    if (checkboxSlot) {
      return renderCellBaseVNs(h, params, $table.callSlot(checkboxSlot, checkboxParams, h))
    }
    const checkVNs = []
    const ons: Record<string, any> = {}
    if (!isHidden) {
      ons.click = (evnt: MouseEvent) => {
        if (!isDisabled && isVisible) {
          $table.triggerCheckRowEvent(evnt, params, !isChecked)
        }
      }
    }
    if (isVisible) {
      checkVNs.push(
        h('span', {
          class: ['vxe-checkbox--icon', indeterminate ? getIcon().TABLE_CHECKBOX_INDETERMINATE : isChecked ? getIcon().TABLE_CHECKBOX_CHECKED : isDisabled ? getIcon().TABLE_CHECKBOX_DISABLED_UNCHECKED : getIcon().TABLE_CHECKBOX_UNCHECKED]
        })
      )
    }
    if (defaultSlot || labelField) {
      checkVNs.push(
        h(
          'span',
          {
            class: 'vxe-checkbox--label'
          },
          defaultSlot ? $table.callSlot(defaultSlot, checkboxParams, h) : XEUtils.get(row, labelField)
        )
      )
    }
    return renderCellBaseVNs(h, params, [
      h(
        'span',
        {
          class: [
            'vxe-cell--checkbox',
            {
              'is--checked': isChecked,
              'is--disabled': isDisabled,
              'is--indeterminate': indeterminate,
              'is--hidden': !isVisible
            }
          ],
          on: ons
        },
        checkVNs
      )
    ])
  },
  renderDeepSelectionCell(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    return Cell.renderDeepNodeBtn(h, params, Cell.renderCheckboxCell(h, params))
  },
  renderCheckboxCellByProp(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, row, column, isHidden } = params
    const tableProps = $table
    const tableReactData = $table as unknown as TableReactData
    const tableInternalData = $table as unknown as TableInternalData
    const { treeConfig } = tableProps
    const { updateCheckboxFlag, isRowGroupStatus } = tableReactData
    const { treeIndeterminateRowMaps } = tableInternalData
    const aggregateOpts = $table.computeAggregateOpts
    const { mapChildrenField } = aggregateOpts
    const checkboxOpts = $table.computeCheckboxOpts
    const { labelField, checkField, checkMethod, visibleMethod } = checkboxOpts
    const indeterminateField = checkboxOpts.indeterminateField || checkboxOpts.halfField
    const { slots } = column
    const defaultSlot = slots ? slots.default : null
    const checkboxSlot = slots ? slots.checkbox : null
    let indeterminate = false
    let isChecked = false
    let isVisible = true
    let isDisabled = false
    if (!isHidden) {
      const rowid = getRowid($table, row)
      isChecked = !!updateCheckboxFlag && XEUtils.get(row, checkField)
      if (checkMethod && isRowGroupStatus && $table.isAggregateRecord(row)) {
        const childList: any[] = row[mapChildrenField || '']
        if (!childList || !childList.length || childList.every((item) => !checkMethod({ $table, row: item }))) {
          isDisabled = true
        }
      } else {
        isVisible = !visibleMethod || visibleMethod({ $table, row })
        isDisabled = checkMethod ? !checkMethod({ $table, row }) : !!checkMethod
      }
      if (treeConfig || isRowGroupStatus) {
        indeterminate = !!treeIndeterminateRowMaps.has(rowid)
      }
    }
    const checkboxParams = { ...params, checked: isChecked, disabled: isDisabled, visible: isVisible, indeterminate }
    if (checkboxSlot) {
      return renderCellBaseVNs(h, params, $table.callSlot(checkboxSlot, checkboxParams, h))
    }
    const checkVNs = []
    const ons: Record<string, any> = {}
    if (!isHidden) {
      ons.click = (evnt: MouseEvent) => {
        if (!isDisabled && isVisible) {
          $table.triggerCheckRowEvent(evnt, params, !isChecked)
        }
      }
    }
    if (isVisible) {
      checkVNs.push(
        h('span', {
          class: ['vxe-checkbox--icon', indeterminate ? getIcon().TABLE_CHECKBOX_INDETERMINATE : isChecked ? getIcon().TABLE_CHECKBOX_CHECKED : isDisabled ? getIcon().TABLE_CHECKBOX_DISABLED_UNCHECKED : getIcon().TABLE_CHECKBOX_UNCHECKED]
        })
      )
    }
    if (defaultSlot || labelField) {
      checkVNs.push(
        h(
          'span',
          {
            class: 'vxe-checkbox--label'
          },
          defaultSlot ? $table.callSlot(defaultSlot, checkboxParams, h) : XEUtils.get(row, labelField)
        )
      )
    }
    return renderCellBaseVNs(h, params, [
      h(
        'span',
        {
          class: [
            'vxe-cell--checkbox',
            {
              'is--checked': isChecked,
              'is--disabled': isDisabled,
              'is--indeterminate': indeterminateField && !isChecked ? row[indeterminateField] : indeterminate,
              'is--hidden': !isVisible
            }
          ],
          on: ons
        },
        checkVNs
      )
    ])
  },
  renderDeepSelectionCellByProp(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    return Cell.renderDeepNodeBtn(h, params, Cell.renderCheckboxCellByProp(h, params))
  },

  /**
   * 展开行
   */
  renderExpandCell(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, isHidden, row, column } = params
    const tableReactData = $table as unknown as TableReactData
    const tableInternalData = $table as unknown as TableInternalData
    const { isRowGroupStatus } = tableReactData
    const { rowExpandedMaps, rowExpandLazyLoadedMaps } = tableInternalData
    const expandOpts = $table.computeExpandOpts
    const { lazy, labelField, iconLoaded, showIcon, iconOpen, iconClose, visibleMethod } = expandOpts
    const { slots } = column
    const defaultSlot = slots ? slots.default : null
    const iconSlot = slots ? slots.icon : null
    let isActive = false
    let isLazyLoading = false
    if (isRowGroupStatus && row.isAggregate) {
      return renderCellBaseVNs(h, params, [])
    }
    if (iconSlot) {
      return renderCellBaseVNs(h, params, $table.callSlot(iconSlot, params, h))
    }
    if (!isHidden) {
      const rowid = getRowid($table, row)
      isActive = !!rowExpandedMaps[rowid]
      if (lazy) {
        isLazyLoading = !!rowExpandLazyLoadedMaps.has(rowid)
      }
    }
    return renderCellBaseVNs(h, params, [
      showIcon && (!visibleMethod || visibleMethod(params))
        ? h(
          'div',
          {
            class: [
              'vxe-table--expanded',
              {
                'is--active': isActive
              }
            ]
          },
          [
            h(
              'span',
              {
                class: 'vxe-table--expand-btn',
                on: {
                  mousedown(evnt: MouseEvent) {
                    evnt.stopPropagation()
                  },
                  click(evnt: MouseEvent) {
                    $table.triggerRowExpandEvent(evnt, params)
                  }
                }
              },
              [
                h('i', {
                  class: isLazyLoading ? iconLoaded || getIcon().TABLE_EXPAND_LOADED : isActive ? iconOpen || getIcon().TABLE_EXPAND_OPEN : iconClose || getIcon().TABLE_EXPAND_CLOSE
                })
              ]
            )
          ]
        )
        : renderEmptyElement($table),
      defaultSlot || labelField
        ? h(
          'span',
          {
            class: 'vxe-table--expand-label'
          },
          defaultSlot ? $table.callSlot(defaultSlot, params, h) : XEUtils.get(row, labelField)
        )
        : renderEmptyElement($table)
    ])
  },
  renderExpandData(h: CreateElement, params: VxeTableDefines.CellRenderDataParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, column } = params
    const { slots, contentRender } = column
    if (slots && slots.content) {
      return $table.callSlot(slots.content, params, h)
    }
    if (contentRender) {
      const rendererOpts = $table.computeRendererOpts
      const compConf = contentRender.name ? rendererOpts[contentRender.name] || renderer.get(contentRender.name) : null
      const rtExpand = compConf ? compConf.renderTableExpand || compConf.renderExpand : null
      if (rtExpand) {
        return getSlotVNs(rtExpand.call($table, h, contentRender, params))
      }
    }
    return []
  },

  /**
   * HTML 标签
   */
  renderHTMLCell(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, column } = params
    const { slots } = column
    if (slots && slots.default) {
      return renderCellBaseVNs(h, params, $table.callSlot(slots.default, params, h))
    }
    return renderCellBaseVNs(h, params, [
      h('span', {
        class: 'vxe-cell--html',
        domProps: {
          innerHTML: getDefaultCellLabel(params)
        }
      })
    ])
  },
  renderDeepHTMLCell(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    return Cell.renderDeepNodeBtn(h, params, Cell.renderHTMLCell(h, params))
  },

  /**
   * 排序和筛选
   */
  renderSortAndFilterHeader(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    return renderHeaderCellBaseVNs(h, params, Cell.renderHeaderTitle(h, params).concat(Cell.renderSortIcon(h, params).concat(Cell.renderFilterIcon(h, params))))
  },

  /**
   * 排序
   */
  renderSortHeader(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    return renderHeaderCellBaseVNs(h, params, Cell.renderHeaderTitle(h, params).concat(Cell.renderSortIcon(h, params)))
  },
  renderSortIcon(h: CreateElement, params: (VxeTableDefines.CellRenderHeaderParams | VxeTableDefines.CellRenderHeaderParams) & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, column } = params
    const sortOpts = $table.computeSortOpts
    const { showIcon, allowBtn, ascTitle, descTitle, iconLayout, iconAsc, iconDesc, iconVisibleMethod } = sortOpts
    const { order, slots } = column
    if (showIcon && (!iconVisibleMethod || iconVisibleMethod(params))) {
      const sortSlot = slots ? slots.sort : null
      return sortSlot
        ? (getSlotVNs($table.callSlot(sortSlot, params, h)) as VNode[])
        : [
            h(
              'span',
              {
                class: ['vxe-cell--sort', `vxe-cell--sort-${iconLayout}-layout`]
              },
              [
                h('i', {
                  class: [
                    'vxe-sort--asc-btn',
                    iconAsc || getIcon().TABLE_SORT_ASC,
                    {
                      'sort--active': order === 'asc'
                    }
                  ],
                  attrs: {
                    title: XEUtils.eqNull(ascTitle) ? getI18n('vxe.table.sortAsc') : `${ascTitle || ''}`
                  },
                  on: allowBtn
                    ? {
                        click(evnt: any) {
                          evnt.stopPropagation()
                          $table.triggerSortEvent(evnt, column, 'asc')
                        }
                      }
                    : undefined
                }),
                h('i', {
                  class: [
                    'vxe-sort--desc-btn',
                    iconDesc || getIcon().TABLE_SORT_DESC,
                    {
                      'sort--active': order === 'desc'
                    }
                  ],
                  attrs: {
                    title: XEUtils.eqNull(descTitle) ? getI18n('vxe.table.sortDesc') : `${descTitle || ''}`
                  },
                  on: allowBtn
                    ? {
                        click(evnt: any) {
                          evnt.stopPropagation()
                          $table.triggerSortEvent(evnt, column, 'desc')
                        }
                      }
                    : undefined
                })
              ]
            )
          ]
    }
    return []
  },

  /**
   * 筛选
   */
  renderFilterHeader(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    return renderHeaderCellBaseVNs(h, params, Cell.renderHeaderTitle(h, params).concat(Cell.renderFilterIcon(h, params)))
  },
  renderFilterIcon(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, column, hasFilter } = params
    const tableReactData = $table as unknown as TableReactData
    const { filterStore } = tableReactData
    const filterOpts = $table.computeFilterOpts
    const { showIcon, iconNone, iconMatch, iconVisibleMethod } = filterOpts
    if (showIcon && (!iconVisibleMethod || iconVisibleMethod(params))) {
      return [
        h(
          'span',
          {
            class: [
              'vxe-cell--filter',
              {
                'is--active': filterStore.visible && filterStore.column === column
              }
            ],
            on: {
              click(evnt: MouseEvent) {
                if ($table.triggerFilterEvent) {
                  $table.triggerFilterEvent(evnt, params.column, params)
                }
              }
            }
          },
          [
            h('i', {
              class: ['vxe-filter--btn', hasFilter ? iconMatch || getIcon().TABLE_FILTER_MATCH : iconNone || getIcon().TABLE_FILTER_NONE],
              attrs: {
                title: getI18n('vxe.table.filter')
              }
            })
          ]
        )
      ]
    }
    return []
  },

  /**
   * 可编辑
   */
  renderEditHeader(h: CreateElement, params: VxeTableDefines.CellRenderHeaderParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, column } = params
    const tableProps = $table
    const { editConfig, editRules } = tableProps
    const editOpts = $table.computeEditOpts
    const { sortable, filters, editRender } = column
    const isEnableEdit = editConfig && isEnableConf(editConfig)
    const editRenderOpts = isEnableEdit && isEnableConf(editRender) ? editRender : null
    let isRequired = false
    if (editRules) {
      const columnRules = column.rules ? column.rules : XEUtils.get(editRules, column.field)
      if (columnRules) {
        isRequired = columnRules.some((rule: any) => rule.required)
      }
    }
    let editIconVNs: VNode[] = []
    if (isEnableEdit) {
      const { showAsterisk, showIcon, icon } = editOpts
      editIconVNs = [
        isRequired && showAsterisk
          ? h(
            'i',
            {
              class: 'vxe-cell--required-icon'
            },
            [
              h('i', {
                class: 'vxe-cell--required-icon'
              })
            ]
          )
          : renderEmptyElement($table),
        editRenderOpts && showIcon
          ? h(
            'i',
            {
              class: 'vxe-cell--edit-icon'
            },
            XEUtils.isFunction(icon)
              ? getSlotVNs(icon({}))
              : [
                  h('i', {
                    class: icon || getIcon().TABLE_EDIT
                  })
                ]
          )
          : renderEmptyElement($table)
      ]
    }
    return renderHeaderCellBaseVNs(
      h,
      params,
      editIconVNs
        .concat(Cell.renderHeaderTitle(h, params))
        .concat(sortable ? Cell.renderSortIcon(h, params) : [])
        .concat(filters ? Cell.renderFilterIcon(h, params) : [])
    )
  },
  // 行格编辑模式
  renderRowEdit(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, column } = params
    const tableProps = $table
    const tableReactData = $table as unknown as TableReactData
    const { editConfig } = tableProps
    const { editStore } = tableReactData
    const { actived } = editStore
    const { editRender } = column
    const isEnableEdit = editConfig && isEnableConf(editConfig)
    const editRenderOpts = isEnableEdit && isEnableConf(editRender) ? editRender : null
    return Cell.runRenderer(h, params, !!(editRenderOpts && actived && actived.row === params.row))
  },
  renderDeepRowEdit(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    return Cell.renderDeepNodeBtn(h, params, Cell.renderRowEdit(h, params))
  },
  // 单元格编辑模式
  renderCellEdit(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    const { $table, column } = params
    const tableProps = $table
    const tableReactData = $table as unknown as TableReactData
    const { editConfig } = tableProps
    const { editStore } = tableReactData
    const { actived } = editStore
    const { editRender } = column
    const isEnableEdit = editConfig && isEnableConf(editConfig)
    const editRenderOpts = isEnableEdit && isEnableConf(editRender) ? editRender : null
    return Cell.runRenderer(h, params, !!(editRenderOpts && actived && actived.row === params.row && actived.column === params.column))
  },
  renderDeepCellEdit(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }) {
    return Cell.renderDeepNodeBtn(h, params, Cell.renderCellEdit(h, params))
  },
  runRenderer(h: CreateElement, params: VxeTableDefines.CellRenderBodyParams & { $table: VxeTableConstructor & VxeTablePrivateMethods }, isEdit: boolean) {
    const { $table, row, column } = params
    const tableProps = $table
    const tableReactData = $table as unknown as TableReactData
    const { editConfig } = tableProps
    const { isRowGroupStatus } = tableReactData
    const { slots, field, editRender, formatter } = column
    const isEnableEdit = editConfig && isEnableConf(editConfig)
    const editRenderOpts = isEnableEdit && isEnableConf(editRender) ? editRender : null
    const defaultSlot = slots ? slots.default : null
    const gcSlot = slots ? slots.groupContent || slots['group-content'] : null
    const cellParams = Object.assign({ $type: '', isEdit }, params)
    if (isEdit && editRenderOpts) {
      if (slots && slots.edit) {
        return $table.callSlot(slots.edit, cellParams, h)
      }
      const rendererOpts = $table.computeRendererOpts
      const compConf = editRenderOpts.name ? rendererOpts[editRenderOpts.name] || renderer.get(editRenderOpts.name) : null
      const rtEdit = compConf ? compConf.renderTableEdit || compConf.renderEdit : null
      if (rtEdit) {
        return getSlotVNs(rtEdit.call($table, h, editRender, cellParams))
      }
      return []
    }

    if (isRowGroupStatus && field && row.isAggregate) {
      const aggRow: VxeTableDefines.AggregateRowInfo = row
      const aggregateOpts = $table.computeAggregateOpts
      const { mapChildrenField } = aggregateOpts
      const groupField = aggRow.groupField
      const groupContent = aggRow.groupContent
      const childList = mapChildrenField ? aggRow[mapChildrenField] || [] : []
      const childCount = aggRow.childCount
      if (gcSlot) {
        return renderCellBaseVNs(h, params, $table.callSlot(gcSlot, Object.assign({ groupField, groupContent, childList, childCount }, params), h))
      }
    } else {
      if (defaultSlot) {
        return renderCellBaseVNs(h, params, $table.callSlot(defaultSlot, cellParams, h))
      }
    }

    // slot default > formatter
    if (formatter) {
      return renderCellBaseVNs(h, params, [
        h(
          'span',
          {
            class: 'vxe-cell--label'
          },
          [getDefaultCellLabel(cellParams)]
        )
      ])
    }
    return Cell.renderDefaultCell(h, cellParams)
  }
}

export default Cell
