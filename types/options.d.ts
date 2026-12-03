/**
 * 解析模板的选项，默认全部为 false
 *
 * 兼容老版本：第二个参数直接传布尔值时，等价于 { noIgnore: true|false }
 */
export interface ParseTemplateOptions {

    /**
     * 是否保留默认会被忽略的内容（目前是注释），默认 false
     */
    noIgnore?: boolean

    /**
     * 是否把 &nbsp; 这类字符实体解码成真实字符，默认 false
     */
    decodeEntities?: boolean

    /**
     * 是否裁剪文本结点首尾的空白字符，默认 false
     */
    trimText?: boolean

    /**
     * toJson() 是否输出注释结点（需要同时开启 noIgnore），默认 false
     */
    commentToJson?: boolean
}
