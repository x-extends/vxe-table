import { h, Teleport, inject, ref, Ref, VNode } from 'vue'
import { defineVxeComponent } from '../../../ui/src/comp'
import XEUtils from 'xe-utils'
import { VxeUI } from '@vxe-ui/core'
import { getFuncText } from '../../../ui/src/utils'
import { getSlotVNs } from '../../../ui/src/vn'
import { isMenuVisible, isMenuDisabled } from './util'

import type { VxeTablePrivateMethods, VxeTableConstructor, VxeTableMethods, VxeTableDefines } from '../../../../types'

const { getIcon, getI18n, renderEmptyElement } = VxeUI

export default /* define-vxe-component start */ defineVxeComponent({
  name: 'VxeTableMenuPanel',
  setup(props, context) {
    const xID = XEUtils.uniqueId()

    const $xeTable = inject('$xeTable', {} as VxeTableConstructor & VxeTableMethods & VxeTablePrivateMethods)

    const { reactData: tableReactData } = $xeTable

    const refElem = ref() as Ref<HTMLDivElement>

    const refMaps = {
      refElem
    }

    const $xeMenuPanel: any = {
      xID,
      props,
      context,
      getRefMaps: () => refMaps
    }

    const renderChildList = (childList: VxeTableDefines.MenuChildOption[], item: VxeTableDefines.MenuFirstOption) => {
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
                onClick(evnt: Event) {
                  $xeTable.ctxMenuLinkEvent(evnt, childItem)
                },
                onMouseover(evnt: Event) {
                  $xeTable.ctxMenuMouseoverEvent(evnt, item, childItem)
                },
                onMouseout(evnt: Event) {
                  $xeTable.ctxMenuMouseoutEvent(evnt, item)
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
                  'div',
                  {
                    class: 'vxe-context-menu--link-content',
                    title: childMenuContent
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
                      ? h('span', {}, getSlotVNs(childSuffixIcon({})))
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
    }

    const renderFirstList = (options: VxeTableDefines.MenuFirstOption[]) => {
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

          const childVNs = renderChildList(childList, item)

          firstOptVNs.push(
            h('li', {
              class: ['vxe-table--context-menu--option', item.className, {
                'link--loading': loading,
                'link--disabled': isDisabled,
                'link--active': item === ctxMenuStore.selected
              }],
              key: index
            }, [
              h('a', {
                class: 'vxe-context-menu--link',
                onClick(evnt: Event) {
                  $xeTable.ctxMenuLinkEvent(evnt, item)
                },
                onMouseover(evnt: Event) {
                  $xeTable.ctxMenuMouseoverEvent(evnt, item)
                },
                onMouseout(evnt: Event) {
                  $xeTable.ctxMenuMouseoutEvent(evnt, item)
                }
              },
              [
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
                        ? h('span', {}, getSlotVNs(prefixIcon({})))
                        : h('span', {}, [
                          h('i', {
                            class: prefixIcon
                          })
                        ]),
                    prefixOpts.content ? h('span', {}, `${prefixOpts.content}`) : renderEmptyElement($xeTable)
                  ]
                ),
                h(
                  'div',
                  {
                    class: 'vxe-context-menu--link-content',
                    title: menuContent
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
                      ? h('span', {}, getSlotVNs(suffixIcon({})))
                      : h('i', {
                        class: suffixIcon || (childVNs.length ? getIcon().TABLE_MENU_OPTIONS : '')
                      }),
                    suffixOpts.content ? h('span', `${suffixOpts.content}`) : renderEmptyElement($xeTable)
                  ]
                )
              ]
              ),
              childVNs.length
                ? h('ul', {
                  class: [
                    'vxe-table--context-menu-clild-wrapper',
                    {
                      'is--show': item === ctxMenuStore.selected && ctxMenuStore.showChild
                    }
                  ]
                }, childVNs)
                : renderEmptyElement($xeTable)
            ])
          )
        }
      })
      return firstOptVNs
    }

    const renderMenu = () => {
      const { ctxMenuStore } = tableReactData
      const { list } = ctxMenuStore
      return list.map((options, gIndex) => {
        return h('ul', {
          class: 'vxe-table--context-menu-group-wrapper',
          key: gIndex
        }, renderFirstList(options))
      })
    }

    const renderVN = () => {
      const { ctxMenuStore } = tableReactData
      const { computeMenuOpts } = $xeTable.getComputeMaps()
      const menuOpts = computeMenuOpts.value
      const { transfer, destroyOnClose, className } = menuOpts
      const { visible } = ctxMenuStore

      return h(Teleport, {
        to: 'body',
        disabled: !transfer
      }, [
        h('div', {
          ref: refElem,
          class: ['vxe-table--context-menu-wrapper', className, {
            'is--visible': visible
          }],
          style: ctxMenuStore.style
        }, (destroyOnClose ? visible : true) ? renderMenu() : []
        )
      ])
    }

    $xeMenuPanel.renderVN = renderVN

    return $xeMenuPanel
  },
  render() {
    return this.renderVN()
  }
}) /* define-vxe-component end */
