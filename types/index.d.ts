interface ItemType {
    /**
    * 父结点
     */
    "parentNode": number

    /**
     * 孩子结点
     */
    "childNodes": Array<number>

    /**
     *  前一个兄弟结点
     */
    "preNode": number

    /**
     * 后一个兄弟结点
     */
    "nextNode": number
}

interface NodeItemType extends ItemType {


    /**
     * 节点类型
     */
    "type": 'tag'

    /**
        * 当前结点的属性
        */
    "attrs": {
        [key: string]: string
    }

    /**
     * 节点名称
     */
    "name": string

}

interface TextItemType extends ItemType {

    /**
     * 节点类型
     */
    "type": 'text'

    /**
        * 文本结点内容
        */
    "content": string
}

interface JsonItemType {
    name: string
    attr: {
        [key: string]: string
    },
    children: Array<string | JsonItemType>
}

interface ResultType {
    valueOf(): Array<NodeItemType | TextItemType>
    toJson(): Array<string | JsonItemType>
}

interface parseTemplateType {
    (template: string, noIgnore?: boolean): ResultType
}

export let parseTemplate: parseTemplateType

