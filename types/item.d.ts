/**
 * 结点之间的关系属性
 *
 * 所有结点（包括根结点）都由一个数组统一管理，
 * 关系属性存的是结点在数组里的下标，没有对应结点时是 null。
 */
export interface ItemType {

    /**
     * 父结点下标
     */
    "parentNode": number | null

    /**
     * 孩子结点下标
     */
    "childNodes": Array<number>

    /**
     * 前一个兄弟结点下标
     */
    "preNode": number | null

    /**
     * 后一个兄弟结点下标
     */
    "nextNode": number | null

    /**
     * 结点层级（根结点为 1）
     */
    "__deep__": number
}

/**
 * 元素结点
 */
export interface TagItemType extends ItemType {

    /**
     * 结点类型
     */
    "type": 'tag'

    /**
     * 结点名称
     */
    "name": string

    /**
     * 当前结点的属性
     */
    "attrs": {
        [key: string]: string
    }

    /**
     * 标签写法：double 表示成对标签，single 表示自闭合标签
     */
    "__tagType__": 'double' | 'single'
}

/**
 * 文本结点
 */
export interface TextItemType extends ItemType {

    /**
     * 结点类型
     */
    "type": 'text'

    /**
     * 文本结点内容
     */
    "content": string
}

/**
 * 注释结点（需要开启 noIgnore）
 */
export interface CommentItemType extends ItemType {

    /**
     * 结点类型
     */
    "type": 'comment'

    /**
     * 注释的内容（不含 <!-- -->）
     */
    "content": string
}

/**
 * valueOf() 返回的结点
 */
export type NodeItemType = TagItemType | TextItemType | CommentItemType
