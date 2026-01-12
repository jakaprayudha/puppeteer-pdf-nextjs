import puppeteer from 'puppeteer'
import fs from 'fs'
import path from 'path'
import Handlebars from 'handlebars'

export async function GET() {
  // Load template
  const templatePath = path.join(process.cwd(), 'templates/invoice.hbs')
  const source = fs.readFileSync(templatePath, 'utf8')
  const template = Handlebars.compile(source)

  // Load logo lokal → base64
  const logoPath = path.join(process.cwd(), 'public/logo.png')
  const logoBase64 = `data:image/png;base64,${fs.readFileSync(logoPath).toString('base64')}`

  // Data invoice
  const html = template({
    logoBase64,
    number: 'INV-2025-001',
    date: '20 Des 2025',
    customer: 'PT Maju Jaya',
    items: [
      { name: 'Subscription Pro', qty: 1, price: 'Rp 1.500.000', total: 'Rp 1.500.000' }
    ],
    subtotal: 'Rp 1.500.000',
    grandTotal: 'Rp 1.500.000'
  })

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  })

  const page = await browser.newPage()
  await page.setContent(html, { waitUntil: 'networkidle0' })

  const pdf = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: {
      top: '80px',
      bottom: '80px',
      left: '40px',
      right: '40px'
    },
    displayHeaderFooter: true,
    footerTemplate: `
      <div style="font-size:10px;width:100%;text-align:center;color:#6b7280;">
        Page <span class="pageNumber"></span> of <span class="totalPages"></span>
      </div>
    `
  })

  await browser.close()

  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename=invoice.pdf'
    }
  })
}