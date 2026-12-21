import { useState } from 'react'
import { ArrowRight, BookOpenText } from 'lucide-react'
import { samplePapers } from './knowledge'
import './bamboo-notes.css'

const samples = [
  {
    name: '阅读灯',
    question: '灯罩上的暗斑从哪来？',
    suggestion:
      '用两种厚度的竹篾，各编一小片灯面。固定光源和距离，拍下交点的投影，再请工坊比较透光和手工用时。',
  },
  {
    name: '折扇',
    question: '扇面合起时，水波纹会断吗？',
    suggestion:
      '先在窄幅试片上标出扇骨和折线，再把主纹移到两条折线之间。展开、半合、收拢各拍一张，核对水波能否连成一线。',
  },
  {
    name: '首饰盒',
    question: '旧编片坏了，能单独换吗？',
    suggestion:
      '把盒盖和编片分开打样，给压圈留两个起片口。请第一次拿到盒子的人按图拆换一次，记下卡住的位置。',
  },
]

export function BambooNotes({ demo }) {
  const [index, select] = useState(0)
  const paper = samplePapers[index]
  const sample = samples[index]
  return (
    <section className="bambooNotes" aria-labelledby="bambooTitle">
      <div>
        <h2 id="bambooTitle">从竹编笔记到第一件样品</h2>
        <p>
          同一门手艺，三份虚构的工坊记录。选一件器物，看看哪些细节值得先做一次试验。
        </p>
        <div className="bambooPicker" role="group" aria-label="选择器物">
          {samples.map(({ name }, i) => (
            <button
              key={name}
              aria-pressed={i === index}
              onClick={() => select(i)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite">
        <a href={paper.source} target="_blank" rel="noreferrer">
          <BookOpenText /> 竹作研究论坛 · {paper.period}
        </a>
        <blockquote>“{paper.text.split('\n').at(-1)}”</blockquote>
        <h3>{sample.question}</h3>
        <p>{sample.suggestion}</p>
        <button className="bambooTry" onClick={demo}>
          用这三份记录做提案 <ArrowRight />
        </button>
      </div>
    </section>
  )
}
