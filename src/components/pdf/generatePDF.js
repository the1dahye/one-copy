import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

async function renderHTML(html, width = 794) {
  const div = document.createElement('div')
  div.style.cssText = `
    position: fixed;
    top: -9999px;
    left: -9999px;
    width: ${width}px;
    background: white;
    font-family: -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif;
    box-sizing: border-box;
  `
  div.innerHTML = html
  document.body.appendChild(div)
  const canvas = await html2canvas(div, { scale: 2, useCORS: true, logging: false })
  document.body.removeChild(div)
  return canvas.toDataURL('image/png')
}

export async function generateTranscriptionPDF({ title, sessionData, pageImages, highlightedSentences }) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageW = pdf.internal.pageSize.getWidth()
  const pageH = pdf.internal.pageSize.getHeight()

  const { startDate, completedDate } = sessionData
  const start = new Date(startDate)
  const end = new Date(completedDate)
  const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1

  // 표지
  const coverImg = await renderHTML(`
    <div style="height:842px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:80px 60px;text-align:center;">
      <div style="font-size:13px;color:#aaa;letter-spacing:6px;margin-bottom:20px;">ONE COPY</div>
      <div style="font-size:40px;font-weight:700;color:#1a1a1a;margin-bottom:32px;">${title}</div>
      <div style="width:36px;height:2px;background:#1a1a1a;margin-bottom:40px;"></div>
      <div style="font-size:15px;color:#555;line-height:2.4;">
        <div>시작일 &nbsp;·&nbsp; ${formatDate(start)}</div>
        <div>완료일 &nbsp;·&nbsp; ${formatDate(end)}</div>
      </div>
      <div style="margin-top:20px;font-size:20px;font-weight:700;color:#1a1a1a;">
        총 ${days}일간의 필사
      </div>
    </div>
  `)
  pdf.addImage(coverImg, 'PNG', 0, 0, pageW, pageH)

  // 하이라이트 문장
  if (highlightedSentences?.length > 0) {
    pdf.addPage()
    const items = highlightedSentences.slice(0, 5).map((s, i) => `
      <div style="margin-bottom:16px;padding:18px 20px;background:#f9f6ee;border-radius:8px;font-size:15px;line-height:1.9;color:#2c2c2c;">
        <span style="color:#aaa;margin-right:10px;">${i + 1}.</span>${s}
      </div>
    `).join('')
    const hlImg = await renderHTML(`
      <div style="padding:70px 60px;">
        <div style="font-size:18px;font-weight:700;color:#1a1a1a;margin-bottom:28px;">자주 필사한 문장</div>
        ${items}
      </div>
    `)
    pdf.addImage(hlImg, 'PNG', 0, 0, pageW, pageH)
  }

  // 필사 캔버스 페이지
  for (let i = 0; i < pageImages.length; i++) {
    if (pageImages[i]) {
      pdf.addPage()
      pdf.addImage(pageImages[i], 'PNG', 5, 5, pageW - 10, pageH - 10)
    }
  }

  pdf.save(`one-copy_${title}_${formatDate(end)}.pdf`)
}

function formatDate(date) {
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
}
