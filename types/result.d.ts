import type { NodeItemType } from './item'
import type { JsonNodeType } from './json'

/**
 * 解析结果：同一棵树，两种取法
 */
export interface ResultType {

    /**
     * 获取解析后的原始结点数组（0 号是自动添加的根结点）
     */
    valueOf(): Array<NodeItemType>

    /**
     * 获取模板的 JSON 格式
     */
    toJson(): Array<JsonNodeType>
}
