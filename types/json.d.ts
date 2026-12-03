/**
 * toJson() 里的元素结点
 */
export interface JsonItemType {

    /**
     * 元素结点不会真的输出这个字段，
     * 这里保留它只是为了让注释结点可以按 type 收窄类型
     */
    type?: 'tag'

    /**
     * 结点名称
     */
    name: string

    /**
     * 当前结点的属性
     */
    attr: {
        [key: string]: string
    }

    /**
     * 孩子结点：文本结点是字符串，元素结点是对象
     */
    children: Array<JsonNodeType>
}

/**
 * toJson() 里的注释结点（需要同时开启 noIgnore 和 commentToJson）
 */
export interface JsonCommentItemType {

    /**
     * 结点类型
     */
    type: 'comment'

    /**
     * 注释的内容（不含 <!-- -->）
     */
    content: string
}

/**
 * toJson() 里可能出现的一项
 */
export type JsonNodeType = string | JsonItemType | JsonCommentItemType
