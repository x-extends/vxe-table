import type { VxeTableDefines } from '../../../types'

export function buildMergeData(mergeConfigs: VxeTableDefines.MergeItem[], mergeMaps: Map<string, VxeTableDefines.MergeCacheItem>, mergeRowMaps: Map<string, VxeTableDefines.MergeCacheRow>, mergeColMaps: Map<string, VxeTableDefines.MergeCacheCol>) {
  mergeMaps.clear()
  mergeRowMaps.clear()
  mergeColMaps.clear()
  if (mergeConfigs && mergeConfigs.length) {
    for (let mIndex = 0; mIndex < mergeConfigs.length; mIndex++) {
      const { row: _rowIndex, col: _columnIndex, rowspan: mergeRowspan, colspan: mergeColspan } = mergeConfigs[mIndex]
      for (let i = 0; i < mergeRowspan; i++) {
        const currRIndex = _rowIndex + i
        for (let j = 0; j < mergeColspan; j++) {
          const currCIndex = _columnIndex + j
          mergeMaps.set(`${currRIndex}:${currCIndex}`, !i && !j
            ? {
                rowspan: mergeRowspan,
                colspan: mergeColspan
              }
            : {
                rowspan: 0,
                colspan: 0
              }
          )
        }
      }
    }
  }
  // 保留 mergeRowMaps， mergeColMaps 暂时不用，待后续优化
}
