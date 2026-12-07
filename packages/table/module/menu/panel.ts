import { CreateElement, VNode } from 'vue'
import { defineVxeComponent } from '../../../ui/src/comp'
import { VxeUI } from '@vxe-ui/core'
import XEUtils from 'xe-utils'
import { getFuncText } from '../../../ui/src/utils'
import { getSlotVNs } from '../../../ui/src/vn'
import { isMenuVisible, isMenuDisabled } from './util'

import type { VxeTableConstructor, VxeTablePrivateMethods, TableReactData, VxeTableDefines } from '../../../../types'

const { getIcon, getI18n, renderEmptyElement } = VxeUI

export default /* define-vxe-component start */ defineVxeComponent({
  name: 'VxeTableMenuPanel',
  inject: {
    $xeTable: {
      default: null
    }
  },
  computed: {
    ...({} as {
      $xeTable(): VxeTableConstructor & VxeTablePrivateMethods
    })
  },
  mounted() {
    const $xeMenuPanel = this
    const $xeTable = $xeMenuPanel.$xeTable
    const menuOpts = $xeTable.computeMenuOpts
    const { transfer } = menuOpts
    const el = $xeMenuPanel.$refs.refElem as HTMLDivElement

    if (transfer && el) {
      document.body.appendChild(el)
    }
  },
  beforeDestroy() {
    const $xeMenuPanel = this
    const el = $xeMenuPanel.$refs.refElem as HTMLDivElement

    if (el && el.parentNode) {
      el.parentNode.removeChild(el)
    }
  },
  methods: {
    renderChildList (h: CreateElement, childList: VxeTableDefines.MenuChildOption[], item: VxeTableDefines.MenuFirstOption) {
      const $xeMenuPanel = this
      const $xeTable = $xeMenuPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const { ctxMenuStore } = tableReactData
      const childVN: VNode[] = []
      childList.forEach((childItem, cIndex) => {
        const isVisible = isMenuVisible(childItem)
        if (isVisible) {
          const { loading: childLoading } = childItem
          const childPrefixOpts = Object.assign({}, childItem.prefixConfig)
          const childPrefixIcon = childPrefixOpts.icon || childItem.prefixIcon
          const childSuffixOpts = Object.assign({}, childItem.suffixConfig)
          const childSuffixIcon = childSuffixOpts.icon || childItem.suffixIcon
          const childMenuContent = getFuncText(childItem.name)
          const isDisabled = isMenuDisabled(childItem)

          childVN.push(
            h('li', {
              class: [
                'vxe-table--context-menu--option',
                childItem.className,
                {
                  'link--loading': childLoading,
                  'link--disabled': isDisabled,
                  'link--active': childItem === ctxMenuStore.selectChild
                }
              ],
              key: cIndex
            }, [
              h('a', {
                class: 'vxe-context-menu--link',
                on: {
                  click(evnt: Event) {
                    $xeTable.ctxMenuLinkEvent(evnt, childItem)
                  },
                  mouseover(evnt: Event) {
                    $xeTable.ctxMenuMouseoverEvent(evnt, item, childItem)
                  },
                  mouseout(evnt: Event) {
                    $xeTable.ctxMenuMouseoutEvent(evnt, item)
                  }
                }
              },
              [
                h(
                  'div',
                  {
                    class: ['vxe-context-menu--link-prefix', childPrefixOpts.className || '']
                  },
                  [
                    childItem.loading
                      ? h('span', {
                        class: getIcon('TABLE_MENU_OPTION_LOADING')
                      })
                      : childPrefixIcon && XEUtils.isFunction(childPrefixIcon)
                        ? h('span', {}, getSlotVNs(childPrefixIcon({})))
                        : h('span', {}, [
                          h('i', {
                            class: childPrefixIcon
                          })
                        ]),
                    childPrefixOpts.content ? h('span', `${childPrefixOpts.content}`) : renderEmptyElement($xeTable)
                  ]
                ),
                h(
                  'span',
                  {
                    class: 'vxe-context-menu--link-content',
                    attrs: {
                      title: childMenuContent
                    }
                  },
                  childLoading ? getI18n('vxe.table.menuLoading') : childMenuContent
                ),
                h(
                  'div',
                  {
                    class: ['vxe-context-menu--link-suffix', childSuffixOpts.className || '']
                  },
                  [
                    childSuffixIcon && XEUtils.isFunction(childSuffixIcon)
                      ? h('span', {}, getSlotVNs(childSuffixIcon.call($xeTable, {})))
                      : h('i', {
                        class: childSuffixIcon
                      }),
                    childSuffixOpts.content ? h('span', `${childSuffixOpts.content}`) : renderEmptyElement($xeTable)
                  ]
                )
              ]
              )
            ])
          )
        }
      })
      return childVN
    },
    renderFirstList (h: CreateElement, options: VxeTableDefines.MenuFirstOption[]) {
      const $xeMenuPanel = this
      const $xeTable = $xeMenuPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const { ctxMenuStore } = tableReactData
      const firstOptVNs: VNode[] = []
      options.forEach((item, index) => {
        const isVisible = isMenuVisible(item)
        if (isVisible) {
          const { loading } = item
          const childList = item.children || []
          const prefixOpts = Object.assign({}, item.prefixConfig)
          const prefixIcon = prefixOpts.icon || item.prefixIcon
          const suffixOpts = Object.assign({}, item.suffixConfig)
          const suffixIcon = suffixOpts.icon || item.suffixIcon
          const menuContent = getFuncText(item.name)
          const isDisabled = isMenuDisabled(item)

          const childVNs = $xeMenuPanel.renderChildList(h, childList, item)

          firstOptVNs.push(
            h(
              'li',
              {
                class: [
                  'vxe-table--context-menu--option',
                  item.className,
                  {
                    'link--loading': loading,
                    'link--disabled': isDisabled,
                    'link--active': item === ctxMenuStore.selected
                  }
                ],
                key: index
              },
              [
                h('a', {
                  class: 'vxe-context-menu--link',
                  on: {
                    click(evnt: Event) {
                      $xeTable.ctxMenuLinkEvent(evnt, item)
                    },
                    mouseover(evnt: Event) {
                      $xeTable.ctxMenuMouseoverEvent(evnt, item)
                    },
                    mouseout(evnt: Event) {
                      $xeTable.ctxMenuMouseoutEvent(evnt, item)
                    }
                  }
                }, [
                  h(
                    'div',
                    {
                      class: ['vxe-context-menu--link-prefix', prefixOpts.className || '']
                    },
                    [
                      loading
                        ? h('span', {
                          class: getIcon('TABLE_MENU_OPTION_LOADING')
                        })
                        : prefixIcon && XEUtils.isFunction(prefixIcon)
                          ? h('span', {}, getSlotVNs(prefixIcon.call($xeTable, {})))
                          : h('span', {}, [
                            h('i', {
                              class: prefixIcon
                            })
                          ]),
                      prefixOpts.content ? h('span', {}, `${prefixOpts.content}`) : renderEmptyElement($xeTable)
                    ]
                  ),
                  h(
                    'span',
                    {
                      class: 'vxe-context-menu--link-content',
                      attrs: {
                        title: menuContent
                      }
                    },
                    loading ? getI18n('vxe.table.menuLoading') : menuContent
                  ),
                  h(
                    'div',
                    {
                      class: ['vxe-context-menu--link-suffix', suffixOpts.className || '']
                    },
                    [
                      suffixIcon && XEUtils.isFunction(suffixIcon)
                        ? h('span', {}, getSlotVNs(suffixIcon.call($xeTable, {})))
                        : h('i', {
                          class: suffixIcon || (childList.length ? getIcon().TABLE_MENU_OPTIONS : '')
                        }),
                      suffixOpts.content ? h('span', `${suffixOpts.content}`) : renderEmptyElement($xeTable)
                    ]
                  )
                ]
                ),
                childList.length
                  ? h('ul', {
                    class: ['vxe-table--context-menu-clild-wrapper', {
                      'is--show': item === ctxMenuStore.selected && ctxMenuStore.showChild
                    }]
                  }, childVNs)
                  : renderEmptyElement($xeTable)
              ])
          )
        }
      })
      return firstOptVNs
    },
    renderMenu (h: CreateElement) {
      const $xeMenuPanel = this
      const $xeTable = $xeMenuPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const { ctxMenuStore } = tableReactData
      const { list } = ctxMenuStore
      return list.map((options, gIndex) => {
        return h('ul', {
          class: 'vxe-table--context-menu-group-wrapper',
          key: gIndex
        }, $xeMenuPanel.renderFirstList(h, options))
      })
    },
    renderVN(h: CreateElement) {
      const $xeMenuPanel = this
      const $xeTable = $xeMenuPanel.$xeTable
      const tableReactData = $xeTable as unknown as TableReactData

      const { ctxMenuStore } = tableReactData
      const menuOpts = $xeTable.computeMenuOpts
      const { destroyOnClose, className } = menuOpts
      const { visible } = ctxMenuStore
      return h('div', {
        ref: 'refElem',
        class: ['vxe-table--context-menu-wrapper', className, {
          'is--visible': visible
        }],
        style: ctxMenuStore.style
      }, (destroyOnClose ? visible : true)
        ? $xeMenuPanel.renderMenu(h)
        : []
      )
    }
  },
  render(h: CreateElement) {
    return (this as any).renderVN(h)
  }
}) /* define-vxe-component end */
