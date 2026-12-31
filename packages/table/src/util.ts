import { watch, reactive } from 'vue'
import XEUtils from 'xe-utils'
import { ColumnInfo } from './columnInfo'
import { isPx, isScale, queryElement, setScrollTop } from '../../ui/src/dom'
import { eqEmptyValue, hasEnableConf } from '../../ui/src/utils'

import type { VxeTableConstructor, VxeTablePrivateMethods, VxeTableDefines, VxeTablePropTypes, TableReactData, TableInternalData } from '../../../types'

function createMap() {
  return new Map()
}

export function createInternalData(): TableInternalData {
  return {
    tZindex: 0,
    currKeyField: '',
    isCurrDeepKey: false,
    elemStore: {},
    // 存放横向 X 虚拟滚动相关的信息
    scrollXStore: {
      preloadSize: 0,
      offsetSize: 0,
      visibleSize: 0,
      visibleStartIndex: 0,
      visibleEndIndex: 0,
      startIndex: 0,
      endIndex: 0
    },
    // 存放纵向 Y 虚拟滚动相关信息
    scrollYStore: {
      preloadSize: 0,
      offsetSize: 0,
      visibleSize: 0,
      visibleStartIndex: 0,
      visibleEndIndex: 0,
      startIndex: 0,
      endIndex: 0
    },
    // 表格宽度
    tableWidth: 0,
    // 表格高度
    tableHeight: 0,
    customHeight: 0,
    customMinHeight: 0,
    customMaxHeight: 0,

    // selectRadioRowObj: null,

    // 当前 hover 行
    hoverRowObj: null,
    hoverRowId: null,
    hoverCol: null,
    // 当前行
    currentRowObj: null,
    currentRowId: null,
    currentCol: null,

    // resizeObserver: undefined,

    // 滚动条
    // scrollObserver: undefined,
    // isThumbDrag: false,
    thumbDragOffset: 0,
    yThumbTop: 0,
    xThumbLeft: 0,
    lastScrollTop: 0,
    lastScrollLeft: 0,

    // 单选框属性，已选中保留的行
    radioReserveRow: null,
    // 复选框属性，已选中保留的行集合
    checkboxReserveRowMap: createMap(),
    // 行数据，已展开保留的行集合
    rowExpandedReserveRowMap: createMap(),
    // 树结构数据，已展开保留的行集合
    treeExpandedReserveRowMap: createMap(),
    // 树结构数据，不确定状态的集合
    treeIndeterminateRowMaps: createMap(),
    // 列表完整数据、条件处理后
    tableFullData: [],
    afterFullData: [],
    afterTreeFullData: [],
    afterGroupFullData: [],
    // 列表条件处理后数据集合
    afterFullRowMaps: createMap(),
    // 树结构完整数据、条件处理后
    tableFullTreeData: [],
    // 行分组全量数据、条件处理后
    tableFullGroupData: [],
    tableSynchData: [],
    tableSourceData: [],
    // 收集的列配置（带分组）
    collectColumn: [],
    // 完整所有列（不带分组）
    tableFullColumn: [],
    // 渲染所有列
    visibleColumn: [],

    // 全量数据集（包括当前和已删除）
    fullAllDataRowIdData: createMap(),
    // 数据集（仅当前）
    fullDataRowIdData: createMap(),
    // 数据集（仅可视）
    visibleDataRowIdData: createMap(),

    keepUpdateFieldMaps: new Set(),

    headerFullDataColData: createMap(),
    footerFullDataRowData: createMap(),

    // 渲染中缓存数据
    sourceDataRowIdData: createMap(),
    fullColumnIdData: createMap(),
    fullColumnFieldData: createMap(),
    fullCellHeightMaps: createMap(),

    fullCellStoreMaps: createMap(),

    // 合并表头单元格的数据
    mergeHeaderList: [],
    mergeHeaderMaps: createMap(),
    // 已合并单元格数据集合
    mergeHeaderCellMaps: createMap(),
    mergeHeaderRowMaps: createMap(),
    mergeHeaderColMaps: createMap(),
    // 合并单元格的数据
    mergeBodyList: [],
    mergeBodyMaps: createMap(),
    // 已合并单元格数据集合
    mergeBodyCellMaps: createMap(),
    mergeBodyRowMaps: createMap(),
    mergeBodyColMaps: createMap(),
    // 合并表尾的数据
    mergeFooterList: [],
    mergeFooterMaps: createMap(),
    // 已合并表尾数据集合
    mergeFooterCellMaps: createMap(),
    mergeFooterRowMaps: createMap(),
    mergeFooterColMaps: createMap(),

    // 已展开的行集合
    rowExpandedMaps: createMap(),
    // 懒加载中的展开行的集合
    rowExpandLazyLoadedMaps: new Set(),
    // 已展开的分组行
    rowGroupExpandedMaps: createMap(),
    // 已展开树节点集合
    treeExpandedMaps: createMap(),
    // 懒加载中的树节点的集合
    treeExpandLazyLoadedMaps: new Set(),
    // 复选框属性，已选中的行集合
    selectCheckboxMaps: createMap(),
    // 已标记的对象集
    pendingRowMaps: createMap(),
    // 已新增的临时行
    insertRowMaps: createMap(),
    // 已删除行
    removeRowMaps: createMap(),

    // 列状态数据缓存
    colCacheMapFlag: 0,
    // colCacheMapResolve: undefined,

    // 行状态数据缓存
    rowCacheMapFlag: 0,
    // rowCacheMapResolve: undefined,

    cvCacheMaps: createMap(),

    // 上一个拖动的行
    // prevDragRow: null,
    // 上一个拖动的列
    // prevDragCol: null,
    // prevDragToChild: false,
    // prevDragPos: '',

    // dragRowlObj: null,
    // dragColObj: null,

    // 表头高度
    tHeaderHeight: 0,
    // 表体高度
    tBodyHeight: 0,
    // 表尾高度
    tFooterHeight: 0,

    stackHistoryStore: {
      undoStacks: [],
      redoStacks: []
    },

    teleportToWrapperElem: null,
    popupToWrapperElem: null,
    customPopupToElem: null,

    lastSTime: 0,

    // isCustomDragStatus: false,

    inited: false,
    tooltipTimeout: null,
    initStatus: false,
    isActivated: false,

    // keyCtxTimeout: undefined,

    // 刷新布局
    // rceTimeout: undefined,
    // rceRunTime: undefined,
    rceDelay: 0,

    // rsePending: false,

    // 滚动属性
    // intoRunScroll: false,
    // inVirtualScroll: false,
    // inWheelScroll: false,

    // inHeaderScroll: false,
    // inBodyScroll: false,
    // inFooterScroll: false,
    // scrollRenderType?: '',

    // isSyncGanttScrollTop: false,

    // 同步滚动
    // lcsTimeout: undefined,
    // lcsRunTime: undefined,

    // 横向虚拟
    // lxRunTime: undefined,
    // lxTimeout: undefined,
    // 纵向虚拟
    // lyRunTime: undefined,
    // lyTimeout: undefined,

    // 动态高度
    // chRunTime: undefined,
    // chTimeout: undefined,

    // isResizeCellHeight: false,

    // autoHeightTimer1: null,
    // autoHeightTimer2: null,

    _hasOjMp: true
    // _sToTime: undefined,
    // _lastResizeTime: undefined,
    // _keyCtx: undefined,
    // _lastCallTime: undefined,
    // _importResolve: undefined,
    // _importReject: undefined,
    // _currFilterParams: undefined,
    // _currMenuParams: undefined
  }
}

export function createReactData(): TableReactData {
  return {
    updateColFlag: 0,
    // 低性能的静态列
    staticColumns: [],
    // 渲染的列分组
    tableGroupColumn: [],
    // 可视区渲染的列
    tableColumn: [],
    // 渲染中的数据
    tableData: [],
    // 是否启用了横向 X 可视渲染方式加载
    scrollXLoad: false,
    // 是否启用了纵向 Y 可视渲染方式加载
    scrollYLoad: false,
    // 是否存在纵向滚动条
    overflowY: true,
    // 是否存在横向滚动条
    overflowX: false,
    // 纵向滚动条的宽度
    scrollbarWidth: 0,
    // 横向滚动条的高度
    scrollbarHeight: 0,

    // 滚动条
    yThumbHeight: 0,
    xThumbWidth: 0,

    // 行高
    rowHeight: 0,
    // 表格父容器的高度
    parentHeight: 0,
    // 是否使用分组表头
    isGroup: false,
    isAllOverflow: false,
    // 复选框属性，是否全选
    isAllSelected: false,
    // 复选框属性，有选中且非全选状态
    isIndeterminate: false,
    // 单选框属性，选中行
    selectRadioRowId: null,
    // 表尾合计数据
    footerTableData: [],
    // 行分组列信息
    rowGroupColumn: null,
    // 展开列信息
    expandColumn: null,
    checkboxColumn: null,
    radioColumn: null,
    // 树节点列信息
    treeNodeColumn: null,
    hasFixedColumn: false,
    // 刷新列标识，当列筛选被改变时，触发表格刷新数据
    upDataFlag: 0,
    // 刷新列标识，当列的特定属性被改变时，触发表格刷新列
    reColumnFlag: 0,
    // 初始化标识
    initStore: {
      filter: false,
      import: false,
      export: false,
      custom: false
    },
    // 自定义列相关的信息
    customStore: {
      btnEl: null,
      isAll: false,
      isIndeterminate: false,
      activeBtn: false,
      activeWrapper: false,
      visible: false,
      maxHeight: null,
      defPopupStyle: {},
      panePopupStyle: {},
      oldSortMaps: {},
      oldFixedMaps: {},
      oldVisibleMaps: {}
    },
    customColumnList: [],
    // 当前选中的筛选列
    filterStore: {
      targetEl: null,
      isAllSelected: false,
      isIndeterminate: false,
      style: null,
      column: null,
      visible: false
    },
    // 存放列相关的信息
    columnStore: {
      leftList: [],
      centerList: [],
      rightList: [],
      resizeList: [],
      pxList: [],
      pxMinList: [],
      autoMinList: [],
      scaleList: [],
      scaleMinList: [],
      autoList: [],
      remainList: []
    },
    // 存放快捷菜单的信息
    ctxMenuStore: {
      selected: null,
      visible: false,
      showChild: false,
      selectChild: null,
      list: [],
      style: null
    },
    // 存放可编辑相关信息
    editStore: {
      indexs: {
        columns: []
      },
      titles: {
        columns: []
      },
      // 选中源
      selected: {
        row: null,
        column: null
      },
      // 已复制源
      copyed: {
        cut: false,
        rows: [],
        columns: []
      },
      // 激活
      actived: {
        row: null,
        column: null
      },
      // 当前被强制聚焦单元格，只会在鼠标点击后算聚焦
      focused: {
        row: null,
        column: null
      }
    },
    // 存放 tooltip 相关信息
    tooltipStore: {
      row: null,
      column: null,
      content: '',
      visible: false,
      type: null,
      currOpts: {}
    },
    // 存放数据校验相关信息
    validStore: {
      visible: false
    },
    validErrorMaps: {},
    // 导入相关信息
    importStore: {
      inited: false,
      file: null,
      type: '',
      modeList: [],
      typeList: [],
      filename: '',
      visible: false
    },
    importParams: {
      mode: '',
      types: null,
      message: true
    },
    // 导出相关信息
    exportStore: {
      inited: false,
      name: '',
      modeList: [],
      typeList: [],
      columns: [],
      isPrint: false,
      hasFooter: false,
      hasMerge: false,
      hasTree: false,
      hasRowGroup: false,
      hasColgroup: false,
      visible: false
    },
    exportParams: {
      filename: '',
      sheetName: '',
      mode: '',
      type: '',
      isColgroup: false,
      isMerge: false,
      isTreeAllExpanded: false,
      isRowGroupAllExpanded: false,
      useStyle: false,
      original: false,
      message: true,
      isHeader: false,
      isTitle: false,
      isFooter: false
    },

    visiblwRowsFlag: 1,

    isRowGroupStatus: false,
    rowGroupList: [],
    aggHandleFields: [],
    aggHandleAggColumns: [],

    rowGroupExpandedFlag: 1,
    rowExpandedFlag: 1,
    treeExpandedFlag: 1,
    updateCheckboxFlag: 1,
    updateLazyLoadFlag: 1,
    pendingRowFlag: 1,
    insertRowFlag: 1,
    removeRowFlag: 1,

    mergeHeadFlag: 1,
    mergeBodyFlag: 1,
    mergeFootFlag: 1,

    rowHeightStore: {
      xlarge: 54,
      large: 52,
      default: 48,
      medium: 44,
      small: 40,
      mini: 36
    },

    scrollVMLoading: false,
    scrollYHeight: 0,
    scrollYTop: 0,
    isScrollYBig: false,
    scrollXLeft: 0,
    scrollXWidth: 0,
    isScrollXBig: false,

    lazScrollLoading: false,

    rowExpandHeightFlag: 1,
    calcCellHeightFlag: 1,
    resizeHeightFlag: 1,
    resizeWidthFlag: 1,

    isCustomStatus: false,
    isCustomDragStatus: true,
    ctPopupFlag: 1,

    isCrossDragRow: false,
    dragRowId: null,
    isCrossDragCol: false,
    dragColId: null,
    dragTipText: '',

    isDragResize: false,
    isRowLoading: false,
    isColLoading: false,

    currColFlag: 1
  }
}

const maxKey = '__max'

export function getRowMaxHeight(chRest: Record<string, number>, isForce: boolean) {
  if (isForce || !chRest[maxKey]) {
    let max = 0
    for (const key in chRest) {
      const val = chRest[key]
      if (key !== maxKey && XEUtils.isNumber(val) && val > max) {
        max = val
      }
    }
    chRest[maxKey] = max
    return max
  }
  return chRest[maxKey]
}

const getAllConvertColumns = (columns: any, parentColumn?: any) => {
  const result: any[] = []
  columns.forEach((column: any) => {
    column.parentId = parentColumn ? parentColumn.id : null
    if (column.visible) {
      if (column.children && column.children.length && column.children.some((column: any) => column.visible)) {
        result.push(column)
        result.push(...getAllConvertColumns(column.children, column))
      } else {
        result.push(column)
      }
    }
  })
  return result
}

export const convertHeaderColumnToRows = (originColumns: any): any[][] => {
  let maxLevel = 1
  const traverse = (column: any, parent?: any) => {
    if (parent) {
      column.level = parent.level + 1
      if (maxLevel < column.level) {
        maxLevel = column.level
      }
    }
    if (column.children && column.children.length && column.children.some((column: any) => column.visible)) {
      let colSpan = 0
      column.children.forEach((subColumn: any) => {
        if (subColumn.visible) {
          traverse(subColumn, column)
          colSpan += subColumn.colSpan
        }
      })
      column.colSpan = colSpan
    } else {
      column.colSpan = 1
    }
  }

  originColumns.forEach((column: any) => {
    column.level = 1
    traverse(column)
  })

  const rows: any[] = []
  for (let i = 0; i < maxLevel; i++) {
    rows.push([])
  }

  const allColumns = getAllConvertColumns(originColumns)

  allColumns.forEach((column) => {
    if (column.children && column.children.length && column.children.some((column: any) => column.visible)) {
      column.rowSpan = 1
    } else {
      column.rowSpan = maxLevel - column.level + 1
    }
    rows[column.level - 1].push(column)
  })

  return rows
}

export function convertHeaderToGridRows(spanColumns: VxeTableDefines.ColumnInfo[][]) {
  const rSize = spanColumns.length
  const cSize = spanColumns[0].reduce((sum, cell) => sum + cell.colSpan, 0)

  const occupiedRows: boolean[][] = []
  const fullRows: any[][] = []
  for (let rIndex = 0; rIndex < rSize; rIndex++) {
    const oCols: boolean[] = []
    const dCols: string[] = []
    for (let cIndex = 0; cIndex < cSize; cIndex++) {
      oCols.push(false)
      dCols.push('')
    }
    occupiedRows.push(oCols)
    fullRows.push(dCols)
  }

  for (let rIndex = 0; rIndex < rSize; rIndex++) {
    let currColIndex = 0
    for (const column of spanColumns[rIndex]) {
      const { colSpan, rowSpan } = column
      let startColIndex = -1
      for (let ccIndex = currColIndex; ccIndex <= cSize - colSpan; ccIndex++) {
        let oFlag = true
        for (let csIndex = 0; csIndex < colSpan; csIndex++) {
          if (occupiedRows[rIndex][ccIndex + csIndex]) {
            oFlag = false
            break
          }
        }
        if (oFlag) {
          startColIndex = ccIndex
          break
        }
      }
      if (startColIndex === -1) {
        for (let j = 0; j <= cSize - colSpan; j++) {
          let oFlag = true
          for (let k = 0; k < colSpan; k++) {
            if (occupiedRows[rIndex][j + k]) {
              oFlag = false
              break
            }
          }
          if (oFlag) {
            startColIndex = j
            break
          }
        }
        if (startColIndex === -1) {
          // error
          break
        }
      }

      for (let srIndex = rIndex; srIndex < rIndex + rowSpan; srIndex++) {
        for (let scIndex = startColIndex; scIndex < startColIndex + colSpan; scIndex++) {
          occupiedRows[srIndex][scIndex] = true
          fullRows[srIndex][scIndex] = column
        }
      }
      currColIndex = startColIndex + colSpan
    }
  }
  return fullRows
}

export function restoreScrollLocation($xeTable: VxeTableConstructor, scrollLeft: number, scrollTop: number) {
  const internalData = $xeTable.internalData

  if (scrollLeft || scrollTop) {
    internalData.intoRunScroll = false
    internalData.inVirtualScroll = false
    internalData.inWheelScroll = false
    internalData.inHeaderScroll = false
    internalData.inBodyScroll = false
    internalData.inFooterScroll = false
    internalData.scrollRenderType = ''
    // 还原滚动状态
    return $xeTable.scrollTo(scrollLeft, scrollTop)
  }
  return $xeTable.clearScroll()
}

export function getRowUniqueId() {
  return XEUtils.uniqueId('row_')
}

/**
 * 生成行的唯一主键
 */
export function createRowId(rowOpts: VxeTablePropTypes.RowConfig, row: any, keyField: string) {
  const { createKeyMethod } = rowOpts
  if (createKeyMethod) {
    return '' + createKeyMethod({ row, keyField })
  }
  return getRowUniqueId()
}

export function hasDeepKey(rowKeyField: string) {
  return rowKeyField.indexOf('.') > -1
}

// 行主键 key
export function getRowkey($xeTable: VxeTableConstructor) {
  const { currKeyField } = $xeTable.internalData
  return currKeyField
}

// 行主键 value
export function getRowid($xeTable: VxeTableConstructor, row: any) {
  const internalData = $xeTable.internalData
  const { isCurrDeepKey, currKeyField } = internalData
  return row ? encodeRowid((isCurrDeepKey ? getDeepRowIdByKey : getFastRowIdByKey)(row, currKeyField)) : ''
}

export function createHandleUpdateRowId($xeTable: VxeTableConstructor) {
  const internalData = $xeTable.internalData
  const { isCurrDeepKey, currKeyField } = internalData
  const { computeRowOpts } = $xeTable.getComputeMaps()
  const rowOpts = computeRowOpts.value
  const updateRId = isCurrDeepKey ? updateDeepRowKey : updateFastRowKey
  return {
    rowKey: currKeyField,
    handleUpdateRowId(row: any) {
      return row ? updateRId(rowOpts, row, currKeyField) : ''
    }
  }
}

export function createHandleGetRowId($xeTable: VxeTableConstructor) {
  const internalData = $xeTable.internalData
  const { isCurrDeepKey, currKeyField } = internalData
  const getRId = isCurrDeepKey ? getDeepRowIdByKey : getFastRowIdByKey
  return {
    rowKey: currKeyField,
    handleGetRowId(row: any) {
      return row ? encodeRowid(getRId(row, currKeyField)) : ''
    }
  }
}

const safeRowIdReg = /^[A-Za-z0-9_\-.!~*'()]*$/

// 编码行主键
export function encodeRowid(rowVal: string | number) {
  if (XEUtils.eqNull(rowVal)) {
    return ''
  }
  if (XEUtils.isNumber(rowVal)) {
    return '' + rowVal
  }
  if (XEUtils.isString(rowVal) && safeRowIdReg.test(rowVal)) {
    return rowVal
  }
  return encodeURIComponent(rowVal)
}

function getDeepRowIdByKey(row: any, rowKeyField: string | number) {
  return XEUtils.get(row, rowKeyField)
}

function updateDeepRowKey(rowOpts: VxeTablePropTypes.RowConfig, row: any, rowKeyField: string) {
  let rowid = encodeRowid(getDeepRowIdByKey(row, rowKeyField))
  if (eqEmptyValue(rowid)) {
    const newRowid = createRowId(rowOpts, row, rowKeyField)
    rowid = '' + newRowid
    XEUtils.set(row, rowKeyField, rowid)
  }
  return rowid
}

function getFastRowIdByKey(row: any, rowKeyField: string) {
  return row[rowKeyField]
}

function updateFastRowKey(rowOpts: VxeTablePropTypes.RowConfig, row: any, rowKeyField: string) {
  let rowid = encodeRowid(getFastRowIdByKey(row, rowKeyField))
  if (eqEmptyValue(rowid)) {
    const newRowid = createRowId(rowOpts, row, rowKeyField)
    rowid = '' + newRowid
    row[rowKeyField] = newRowid
  }
  return rowid
}

export interface XEColumnInstance {
  columnConfig: ColumnInfo
}

export function handleFieldOrColumn($xeTable: VxeTableConstructor, fieldOrColumn: string | VxeTableDefines.ColumnInfo | null) {
  if (fieldOrColumn) {
    return XEUtils.isString(fieldOrColumn) || XEUtils.isNumber(fieldOrColumn) ? $xeTable.getColumnByField(`${fieldOrColumn}`) : fieldOrColumn
  }
  return null
}

export function handleRowidOrRow($xeTable: VxeTableConstructor, rowidOrRow: any) {
  if (rowidOrRow) {
    const rowid = XEUtils.isString(rowidOrRow) || XEUtils.isNumber(rowidOrRow) ? rowidOrRow : getRowid($xeTable, rowidOrRow)
    return $xeTable.getRowById(rowid)
  }
  return null
}

export function getCellRestHeight(rowRest: VxeTableDefines.RowCacheItem, cellOpts: VxeTablePropTypes.CellConfig, rowOpts: VxeTablePropTypes.RowConfig, defaultRowHeight: number) {
  const { height, minHeight, maxHeight } = cellOpts
  let cellHeight = rowRest.resizeHeight || height || rowOpts.height || rowRest.height || defaultRowHeight
  if (maxHeight && maxHeight <= cellHeight) {
    cellHeight = maxHeight
  }
  if (minHeight && minHeight >= cellHeight) {
    cellHeight = minHeight
  }
  return cellHeight
}

function getPaddingLeftRightSize(elem: HTMLElement | null) {
  if (elem) {
    const computedStyle = getComputedStyle(elem)
    const paddingLeft = XEUtils.toNumber(computedStyle.paddingLeft)
    const paddingRight = XEUtils.toNumber(computedStyle.paddingRight)
    return paddingLeft + paddingRight
  }
  return 0
}

function getElementMarginAndWidth(elem: HTMLElement | null) {
  if (elem) {
    const computedStyle = getComputedStyle(elem)
    const marginLeft = XEUtils.toNumber(computedStyle.marginLeft)
    const marginRight = XEUtils.toNumber(computedStyle.marginRight)
    return elem.offsetWidth + marginLeft + marginRight
  }
  return 0
}

export function toFilters(filters: any, colid?: string | number) {
  if (filters) {
    if (XEUtils.isArray(filters)) {
      return filters.map(({ label, value, data, resetValue, checked }) => {
        return { label, value, data, resetValue, checked: !!checked, _checked: !!checked, _colId: colid }
      })
    }
    return []
  }
  return filters
}

export function toTreePathSeq(path: any[]) {
  return path.map((num, i) => (i % 2 === 0 ? Number(num) + 1 : '.')).join('')
}

export function getCellValue(row: any, column: VxeTableDefines.ColumnInfo | null) {
  if (column) {
    return XEUtils.get(row, column.field)
  }
  return null
}

export function setCellValue(row: any, column: VxeTableDefines.ColumnInfo | null, value: any) {
  if (column) {
    XEUtils.set(row, column.field, value)
  }
}

export function syncFixedScrollTop(elemStore: Record<string, any>) {
  const mainScrollElem = getRefElem(elemStore['main-body-scroll'])
  if (!mainScrollElem) {
    return
  }
  const scrollTop = mainScrollElem.scrollTop
  const leftScrollElem = getRefElem(elemStore['left-body-scroll'])
  const rightScrollElem = getRefElem(elemStore['right-body-scroll'])
  if (leftScrollElem && leftScrollElem.scrollTop !== scrollTop) {
    setScrollTop(leftScrollElem, scrollTop)
  }
  if (rightScrollElem && rightScrollElem.scrollTop !== scrollTop) {
    setScrollTop(rightScrollElem, scrollTop)
  }
}

export function getRefElem(refEl: any) {
  if (refEl) {
    const rest = refEl.value
    if (rest) {
      return (rest.$el || rest) as HTMLElement
    }
  }
  return null
}

export function getCalcHeight(height: number | 'unset' | undefined | null) {
  if (height === 'unset') {
    return 0
  }
  return height || 0
}

/**
 * 列宽拖动最大宽度
 */
export function getColReMaxWidth(params: (VxeTableDefines.CellRenderHeaderParams | VxeTableDefines.CellRenderBodyParams | VxeTableDefines.CellRenderFooterParams) & { cell: HTMLTableCellElement }) {
  const { $table, column, cell } = params
  const internalData = $table.internalData
  const { elemStore } = internalData
  const { computeColumnOpts, computeResizableOpts } = $table.getComputeMaps()
  const resizableOpts = computeResizableOpts.value
  const columnOpts = computeColumnOpts.value
  const { maxWidth: reMaxWidth } = resizableOpts
  const colMaxWidth = column.maxWidth || columnOpts.maxWidth
  // 如果自定义调整宽度逻辑
  if (reMaxWidth) {
    const customMaxWidth = XEUtils.isFunction(reMaxWidth) ? reMaxWidth(params) : reMaxWidth
    if (customMaxWidth !== 'auto') {
      return Math.max(1, XEUtils.toNumber(customMaxWidth))
    }
  }
  const minTitleWidth = XEUtils.floor((XEUtils.toNumber(getComputedStyle(cell).fontSize) || 14) * 1.8)
  const paddingLeftRight = getPaddingLeftRightSize(cell) + getPaddingLeftRightSize(queryElement(cell, '.vxe-cell'))
  const mWidth = minTitleWidth + paddingLeftRight
  // 如果设置最小宽
  if (colMaxWidth) {
    const bodyScrollElem = getRefElem(elemStore['main-body-scroll'])
    if (bodyScrollElem) {
      if (isScale(colMaxWidth)) {
        const bodyWidth = bodyScrollElem.clientWidth - 1
        const meanWidth = bodyWidth / 100
        return Math.max(mWidth, Math.floor(XEUtils.toInteger(colMaxWidth) * meanWidth))
      } else if (isPx(colMaxWidth)) {
        return Math.max(mWidth, XEUtils.toInteger(colMaxWidth))
      }
    }
  }
  return -1
}

/**
 * 列宽拖动最小宽度
 */
export function getColReMinWidth(params: (VxeTableDefines.CellRenderHeaderParams | VxeTableDefines.CellRenderBodyParams | VxeTableDefines.CellRenderFooterParams) & { cell: HTMLTableCellElement }) {
  const { $table, column, cell } = params
  const tableProps = $table.props
  const internalData = $table.internalData
  const { computeColumnOpts, computeResizableOpts } = $table.getComputeMaps()
  const resizableOpts = computeResizableOpts.value
  const columnOpts = computeColumnOpts.value
  const { minWidth: reMinWidth } = resizableOpts
  // 如果自定义调整宽度逻辑
  if (reMinWidth) {
    const customMinWidth = XEUtils.isFunction(reMinWidth) ? reMinWidth(params) : reMinWidth
    if (customMinWidth !== 'auto') {
      return Math.max(1, XEUtils.toNumber(customMinWidth))
    }
  }
  const { elemStore } = internalData
  const { showHeaderOverflow: allColumnHeaderOverflow } = tableProps
  const { showHeaderOverflow } = column
  const colMinWidth = column.minWidth || columnOpts.minWidth
  const headOverflow = XEUtils.isUndefined(showHeaderOverflow) || XEUtils.isNull(showHeaderOverflow) ? allColumnHeaderOverflow : showHeaderOverflow
  const showEllipsis = headOverflow === 'ellipsis'
  const showTitle = headOverflow === 'title'
  const showTooltip = headOverflow === true || headOverflow === 'tooltip'
  const hasEllipsis = showTitle || showTooltip || showEllipsis
  const minTitleWidth = XEUtils.floor((XEUtils.toNumber(getComputedStyle(cell).fontSize) || 14) * 1.8)
  const paddingLeftRight = getPaddingLeftRightSize(cell) + getPaddingLeftRightSize(queryElement(cell, '.vxe-cell'))
  let mWidth = minTitleWidth + paddingLeftRight
  // 默认最小宽处理
  if (hasEllipsis) {
    const dragIconWidth = getElementMarginAndWidth(queryElement(cell, '.vxe-cell--drag-handle'))
    const checkboxIconWidth = getElementMarginAndWidth(queryElement(cell, '.vxe-cell--checkbox'))
    const requiredIconWidth = getElementMarginAndWidth(queryElement(cell, '.vxe-cell--required-icon'))
    const editIconWidth = getElementMarginAndWidth(queryElement(cell, '.vxe-cell--edit-icon'))
    const prefixIconWidth = getElementMarginAndWidth(queryElement(cell, '.vxe-cell-title-prefix-icon'))
    const suffixIconWidth = getElementMarginAndWidth(queryElement(cell, '.vxe-cell-title-suffix-icon'))
    const sortIconWidth = getElementMarginAndWidth(queryElement(cell, '.vxe-cell--sort'))
    const filterIconWidth = getElementMarginAndWidth(queryElement(cell, '.vxe-cell--filter'))
    mWidth += dragIconWidth + checkboxIconWidth + requiredIconWidth + editIconWidth + prefixIconWidth + suffixIconWidth + filterIconWidth + sortIconWidth
  }
  // 如果设置最小宽
  if (colMinWidth) {
    const bodyScrollElem = getRefElem(elemStore['main-body-scroll'])
    if (bodyScrollElem) {
      if (isScale(colMinWidth)) {
        const bodyWidth = bodyScrollElem.clientWidth - 1
        const meanWidth = bodyWidth / 100
        return Math.max(mWidth, Math.floor(XEUtils.toInteger(colMinWidth) * meanWidth))
      } else if (isPx(colMinWidth)) {
        return Math.max(mWidth, XEUtils.toInteger(colMinWidth))
      }
    }
  }
  return mWidth
}

export function isColumnInfo(column: any): column is ColumnInfo {
  return column && (column.constructor === ColumnInfo || column instanceof ColumnInfo)
}

// 获取所有的列，排除分组
export function getColumnList(columns: VxeTableDefines.ColumnInfo[]) {
  const result: VxeTableDefines.ColumnInfo[] = []
  columns.forEach((column) => {
    result.push(...(column.children && column.children.length ? getColumnList(column.children) : [column]))
  })
  return result
}

export function createColumn($xeTable: VxeTableConstructor & VxeTablePrivateMethods, options: VxeTableDefines.ColumnOptions | VxeTableDefines.ColumnInfo, renderOptions: any): any {
  return isColumnInfo(options) ? options : reactive(new ColumnInfo($xeTable, options, renderOptions))
}

export function watchColumn($xeTable: VxeTableConstructor & VxeTablePrivateMethods, props: any, column: ColumnInfo) {
  Object.keys(props).forEach((name) => {
    watch(
      () => props[name],
      (value: any) => {
        column.update(name, value)
        if ($xeTable) {
          if (name === 'filters') {
            $xeTable.setFilter(column as any, value)
            $xeTable.handleUpdateDataQueue()
          } else if (['visible', 'fixed', 'width', 'minWidth', 'maxWidth'].includes(name)) {
            $xeTable.handleRefreshColumnQueue()
          }
        }
      }
    )
  })
}

export function assembleColumn($xeTable: VxeTableConstructor & VxeTablePrivateMethods, elem: HTMLElement, column: ColumnInfo, colgroup: XEColumnInstance | null) {
  const { reactData } = $xeTable
  const { staticColumns } = reactData
  const parentElem = elem.parentNode
  const parentColumn = colgroup ? colgroup.columnConfig : null
  const parentCols = parentColumn ? parentColumn.children : staticColumns
  if (parentElem && parentCols) {
    column.defaultParentId = parentColumn ? parentColumn.id : null
    parentCols.splice(XEUtils.arrayIndexOf(parentElem.children, elem), 0, column)
    reactData.staticColumns = staticColumns.slice(0)
  }
}

export function destroyColumn($xeTable: VxeTableConstructor & VxeTablePrivateMethods, column: ColumnInfo) {
  const { reactData } = $xeTable
  const { staticColumns } = reactData
  const matchObj = XEUtils.findTree(staticColumns, (item) => item.id === column.id, { children: 'children' })
  if (matchObj) {
    matchObj.items.splice(matchObj.index, 1)
  }
  reactData.staticColumns = staticColumns.slice(0)
}

export function getRootColumn($xeTable: VxeTableConstructor & VxeTablePrivateMethods, column: ColumnInfo) {
  const { internalData } = $xeTable

  const { fullColumnIdData } = internalData
  if (!column) {
    return null
  }
  let parentColId = column.parentId
  while (parentColId) {
    const colRest = fullColumnIdData.get(parentColId)
    if (!colRest) {
      break
    }
    const column = colRest.column
    parentColId = column.parentId
    if (!parentColId) {
      return column
    }
  }
  return column
}

export function getFirstChildColumn(column: VxeTableDefines.ColumnInfo): VxeTableDefines.ColumnInfo {
  const { children } = column
  if (children && children.length) {
    return getFirstChildColumn(XEUtils.first(children))
  }
  return column
}

export function getLastChildColumn(column: VxeTableDefines.ColumnInfo): VxeTableDefines.ColumnInfo {
  const { children } = column
  if (children && children.length) {
    return getFirstChildColumn(XEUtils.last(children))
  }
  return column
}

export function clearTableDefaultStatus($xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  const { props, internalData } = $xeTable

  const { keyboardConfig, mouseConfig } = props
  const { computeMouseOpts, computeKeyboardOpts } = $xeTable.getComputeMaps()
  const mouseOpts = computeMouseOpts.value
  const keyboardOpts = computeKeyboardOpts.value
  internalData.initStatus = false
  const actionList = [
    $xeTable.clearSort(),
    $xeTable.clearCurrentRow(),
    $xeTable.clearCurrentColumn(),
    $xeTable.clearRadioRow(),
    $xeTable.clearRadioReserve(),
    $xeTable.clearCheckboxRow(),
    $xeTable.clearCheckboxReserve(),
    $xeTable.clearRowExpand(),
    $xeTable.clearTreeExpand(),
    $xeTable.clearTreeExpandReserve(),
    $xeTable.clearPendingRow()
  ]
  if ($xeTable.clearFilter) {
    actionList.push($xeTable.clearFilter())
  }
  if ($xeTable.clearSelected && (hasEnableConf(keyboardConfig, keyboardOpts) || hasEnableConf(mouseConfig, mouseOpts))) {
    actionList.push($xeTable.clearSelected())
  }
  if ($xeTable.clearCellAreas && hasEnableConf(mouseConfig, mouseOpts)) {
    actionList.push($xeTable.clearCellAreas(), $xeTable.clearCopyCellArea())
  }
  return Promise.all(actionList).then(() => {
    return $xeTable.clearScroll()
  })
}

export function clearTableAllStatus($xeTable: VxeTableConstructor & VxeTablePrivateMethods) {
  if ($xeTable.clearFilter) {
    $xeTable.clearFilter()
  }
  return clearTableDefaultStatus($xeTable)
}

export function rowToVisible($xeTable: VxeTableConstructor & VxeTablePrivateMethods, row: any) {
  const reactData = $xeTable.reactData
  const internalData = $xeTable.internalData

  const { computeLeftFixedWidth, computeRightFixedWidth, computeRowOpts, computeCellOpts, computeDefaultRowHeight } = $xeTable.getComputeMaps()
  const { scrollYLoad, scrollYTop, isAllOverflow } = reactData
  const { elemStore, afterFullData, fullAllDataRowIdData, isResizeCellHeight } = internalData
  const rowOpts = computeRowOpts.value
  const cellOpts = computeCellOpts.value
  const defaultRowHeight = computeDefaultRowHeight.value
  const leftFixedWidth = computeLeftFixedWidth.value
  const rightFixedWidth = computeRightFixedWidth.value
  const bodyScrollElem = getRefElem(elemStore['main-body-scroll'])
  const rowid = getRowid($xeTable, row)
  if (bodyScrollElem) {
    const bodyHeight = bodyScrollElem.clientHeight
    const bodyScrollTop = bodyScrollElem.scrollTop
    const trElem: HTMLTableRowElement | null = bodyScrollElem.querySelector(`[rowid="${rowid}"]`)
    if (trElem) {
      const trOffsetTop = trElem.offsetTop + (scrollYLoad ? scrollYTop : 0)
      const trHeight = trElem.clientHeight
      // 检测行是否在可视区中
      if (trOffsetTop < bodyScrollTop || trOffsetTop > bodyScrollTop + bodyHeight) {
        return $xeTable.scrollTo(null, trOffsetTop)
      } else if (trOffsetTop + trHeight >= bodyHeight + bodyScrollTop) {
        return $xeTable.scrollTo(null, bodyScrollTop + trHeight)
      }
    } else {
      // 如果是虚拟渲染滚动
      if (scrollYLoad) {
        const isCustomCellHeight = isResizeCellHeight || cellOpts.height || rowOpts.height
        if (!isCustomCellHeight && isAllOverflow) {
          return $xeTable.scrollTo(null, ($xeTable.findRowIndexOf(afterFullData, row) - 1) * defaultRowHeight)
        }
        const rowRest = fullAllDataRowIdData.get(rowid) || ({} as VxeTableDefines.RowCacheItem)
        const rHeight = rowRest.resizeHeight || cellOpts.height || rowOpts.height || rowRest.height || defaultRowHeight
        const scrollTop = rowRest.oTop
        if (scrollTop < bodyScrollTop) {
          return $xeTable.scrollTo(null, scrollTop - leftFixedWidth - 1)
        }
        return $xeTable.scrollTo(null, scrollTop + rHeight - (bodyHeight - rightFixedWidth - 1))
      }
    }
  }
  return Promise.resolve()
}

export function colToVisible($xeTable: VxeTableConstructor & VxeTablePrivateMethods, isForce: boolean, column: VxeTableDefines.ColumnInfo, row?: any) {
  const reactData = $xeTable.reactData
  const internalData = $xeTable.internalData

  const { computeLeftFixedWidth, computeRightFixedWidth } = $xeTable.getComputeMaps()
  const { scrollXLoad, scrollXLeft } = reactData
  const { elemStore, visibleColumn } = internalData
  const leftFixedWidth = computeLeftFixedWidth.value
  const rightFixedWidth = computeRightFixedWidth.value
  const bodyScrollElem = getRefElem(elemStore['main-body-scroll'])
  if (column.fixed) {
    return Promise.resolve()
  }
  if (bodyScrollElem) {
    const bodyWidth = bodyScrollElem.clientWidth
    const bodyScrollLeft = bodyScrollElem.scrollLeft
    let tdElem: HTMLTableCellElement | null = null
    if (row) {
      const rowid = getRowid($xeTable, row)
      tdElem = bodyScrollElem.querySelector(`[rowid="${rowid}"] .${column.id}`)
    }
    if (!tdElem) {
      tdElem = bodyScrollElem.querySelector(`.${column.id}`)
    }
    if (tdElem) {
      const tdOffsetLeft = tdElem.offsetLeft + (scrollXLoad ? scrollXLeft : 0)
      const cellWidth = tdElem.clientWidth
      // 检测是否在可视区中
      if (isForce || (!(tdOffsetLeft <= bodyScrollLeft + leftFixedWidth && tdOffsetLeft + cellWidth > bodyScrollLeft + leftFixedWidth) && !(tdOffsetLeft >= bodyScrollLeft + leftFixedWidth && tdOffsetLeft < bodyScrollLeft + bodyWidth - rightFixedWidth))) {
        if (tdOffsetLeft < bodyScrollLeft + leftFixedWidth) {
          return $xeTable.scrollTo(tdOffsetLeft - leftFixedWidth - 1)
        } else if (tdOffsetLeft + cellWidth - bodyScrollLeft > bodyWidth - rightFixedWidth) {
          return $xeTable.scrollTo(tdOffsetLeft + cellWidth - (bodyWidth - rightFixedWidth - 1))
        }
      }
    } else {
      if (scrollXLoad) {
        let tdOffsetLeft = 0
        const cellWidth = column.renderWidth
        for (let i = 0; i < visibleColumn.length; i++) {
          const currCol = visibleColumn[i]
          if (currCol === column || currCol.id === column.id) {
            break
          }
          tdOffsetLeft += currCol.renderWidth
        }
        // 检测是否在可视区中
        if (isForce || (!(tdOffsetLeft <= bodyScrollLeft + leftFixedWidth && tdOffsetLeft + cellWidth > bodyScrollLeft + leftFixedWidth) && !(tdOffsetLeft >= bodyScrollLeft + leftFixedWidth && tdOffsetLeft < bodyScrollLeft + bodyWidth - rightFixedWidth))) {
          if (tdOffsetLeft < bodyScrollLeft) {
            return $xeTable.scrollTo(tdOffsetLeft - leftFixedWidth - 1)
          }
          return $xeTable.scrollTo(tdOffsetLeft + cellWidth - (bodyWidth - rightFixedWidth - 1))
        }
      }
    }
  }
  return Promise.resolve()
}

function hangleBolleanDefaultValue(currVal: boolean | null | undefined, defVal: boolean | null | undefined) {
  return XEUtils.isBoolean(currVal) ? currVal : defVal
}

export function handleCustomStoreConfig($xeTable: VxeTableConstructor) {
  const { computeCustomOpts } = $xeTable.getComputeMaps()
  const customOpts = computeCustomOpts.value
  const { storage, storeOptions } = customOpts

  const isAllCustom = storage === true
  const storageOpts: VxeTableDefines.VxeTableCustomStorageObj = Object.assign({}, isAllCustom ? {} : storage || {}, storeOptions)
  const isCustomAlign = hangleBolleanDefaultValue(storageOpts.align, isAllCustom)
  const isCustomHeaderAlign = hangleBolleanDefaultValue(storageOpts.headerAlign, isAllCustom)
  const isCustomFooterAlign = hangleBolleanDefaultValue(storageOpts.footerAlign, isAllCustom)
  const isCustomResizable = hangleBolleanDefaultValue(storageOpts.resizable, isAllCustom)
  const isCustomVisible = hangleBolleanDefaultValue(storageOpts.visible, isAllCustom)
  const isCustomFixed = hangleBolleanDefaultValue(storageOpts.fixed, isAllCustom)
  const isCustomSort = hangleBolleanDefaultValue(storageOpts.sort, isAllCustom)
  const isCustomAggGroup = hangleBolleanDefaultValue(storageOpts.aggGroup, isAllCustom)
  const isCustomAggFunc = hangleBolleanDefaultValue(storageOpts.aggFunc, isAllCustom)
  const isCustomPager = hangleBolleanDefaultValue(storageOpts.pager, isAllCustom)
  return {
    isCustomAlign,
    isCustomHeaderAlign,
    isCustomFooterAlign,
    isCustomResizable,
    isCustomVisible,
    isCustomFixed,
    isCustomSort,
    isCustomAggGroup,
    isCustomAggFunc,
    isCustomPager
  }
}

const rowCacheSliceQueue: Array<() => void> = []
let rowCacheSliceChannel: MessageChannel | null = null

const flushRowCacheSlice = () => {
  const task = rowCacheSliceQueue.shift()
  if (task) {
    try {
      task()
    } catch (err) {
      console.error(err)
    }
  }
}

export function scheduleRowCacheSlice(task: () => void) {
  rowCacheSliceQueue.push(task)
  if (typeof window !== 'undefined' && typeof MessageChannel !== 'undefined') {
    if (!rowCacheSliceChannel) {
      rowCacheSliceChannel = new MessageChannel()
      rowCacheSliceChannel.port1.onmessage = flushRowCacheSlice
    }
    rowCacheSliceChannel.port2.postMessage(null)
  } else {
    setTimeout(flushRowCacheSlice, 0)
  }
}

// 开始新一轮行缓存：递增标记抢占旧切片，旧切片在下一宏任务检测到标记变化后自行结束并 resolve
export function beginRowCacheSlice($xeTable: VxeTableConstructor) {
  $xeTable.internalData.rowCacheMapResolve = undefined
  return ++$xeTable.internalData.rowCacheMapFlag
}

// 列缓存与行缓存共用宏任务调度队列
export const scheduleColumnCacheSlice = scheduleRowCacheSlice

// 开始新一轮列缓存：递增标记抢占旧切片，旧切片在下一宏任务检测到标记变化后自行结束并 resolve
export function beginColumnCacheSlice($xeTable: VxeTableConstructor) {
  $xeTable.internalData.colCacheMapResolve = undefined
  return ++$xeTable.internalData.colCacheMapFlag
}
