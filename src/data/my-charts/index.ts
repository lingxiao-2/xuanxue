/** 本人的五份排盘导出（八字 / 紫微 / 西占 / 印占 / 七政四余），第一次打开时直接导入「本人」档案 */
import bazi from './bazi.txt?raw'
import vedic from './vedic.txt?raw'
import western from './western.txt?raw'
import zhengyu from './zhengyu.txt?raw'
import zwds from './zwds.txt?raw'

export const MY_EXPORT = [bazi, zwds, western, vedic, zhengyu].join('\n\n')
