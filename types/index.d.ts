import type { ParseTemplateOptions } from './options'
import type { ResultType } from './result'

export * from './item'
export * from './json'
export * from './options'
export * from './result'

/**
 * parseTemplate 的完整签名
 */
export interface ParseTemplateType {

    /**
     * 解析 xhtml 模板字符串
     *
     * @param template 模板字符串
     * @param options 选项，也可以直接传布尔值表示 noIgnore
     */
    (template: string, options?: ParseTemplateOptions): ResultType

    /**
     * @deprecated 请使用 options 形式
     */
    (template: string, noIgnore?: boolean): ResultType
}

export let parseTemplate: ParseTemplateType
