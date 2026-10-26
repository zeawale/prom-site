import 'dotenv/config'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { getPayload } from 'payload'
import config from '../payload.config'
import type { Service } from '../payload-types'

/**
 * Карточка «1С:Всегда» в каталоге сервисов.
 *
 * Зачем: 21.10.2026 фирма «1С» начала продажи «1С:Всегда» — синхронизации
 * локальной базы с копией в 1С:Фреш — и просит партнёров разместить его на
 * сайте. Текст берётся из 1c_services_catalog.json, как у остальных
 * сервисов, чтобы полный seed на чистой базе дал то же самое.
 *
 * Трогает только сервис 1c-vsegda: создаёт его, если нет, иначе
 * перезаписывает. Остальной каталог не меняет, поэтому сид безопасно
 * запускать на проде. Если карточку правили в админке, правки пропадут.
 */

const SLUG = '1c-vsegda'

const dirname = path.dirname(fileURLToPath(import.meta.url))

type RawService = {
  id: string
  category_ids: string[]
  is_popular: boolean
  is_new: boolean
  icon: NonNullable<Service['icon']>
  title: string
  headline: string
  description: string
  related_ids: string[]
  popup: {
    who_needs_it: string[]
    how_it_works: { step: number; title: string; description: string }[]
    requirements: string[]
    cta_text: string
  }
  source_urls: string[]
}

const seed = async () => {
  const raw: RawService[] = JSON.parse(
    fs.readFileSync(path.resolve(dirname, '1c_services_catalog.json'), 'utf-8'),
  )
  const s = raw.find((r) => r.id === SLUG)
  if (!s) throw new Error(`Нет ${SLUG} в 1c_services_catalog.json`)

  const payload = await getPayload({ config })
  const context = { disableRevalidate: true }

  const { docs: cats } = await payload.find({
    collection: 'categories',
    where: { slug: { equals: s.category_ids[0] } },
    limit: 1,
  })
  if (!cats.length) throw new Error(`Нет категории ${s.category_ids[0]} (сначала pnpm seed)`)

  const { docs: relatedDocs } = await payload.find({
    collection: 'services',
    where: { slug: { in: s.related_ids } },
    limit: s.related_ids.length,
    depth: 0,
  })
  const related = s.related_ids.map((r) => {
    const doc = relatedDocs.find((d) => d.slug === r)
    if (!doc) throw new Error(`Битая ссылка ${r} в ${s.id}`)
    return doc.id
  })

  const data = {
    slug: s.id,
    title: s.title,
    headline: s.headline,
    description: s.description,
    category: cats[0].id,
    icon: s.icon,
    isPopular: s.is_popular,
    isNew: s.is_new,
    related,
    popup: {
      whoNeedsIt: s.popup.who_needs_it.map((text) => ({ text })),
      howItWorks: s.popup.how_it_works.map(({ title, description }) => ({ title, description })),
      requirements: s.popup.requirements.map((text) => ({ text })),
      ctaText: s.popup.cta_text,
    },
    sourceUrls: s.source_urls.map((url) => ({ url })),
  }

  const { docs: existing } = await payload.find({
    collection: 'services',
    where: { slug: { equals: SLUG } },
    limit: 1,
    depth: 0,
  })

  if (existing.length) {
    await payload.update({ context, collection: 'services', id: existing[0].id, data })
    console.log(`Сервис ${SLUG} обновлён.`)
  } else {
    await payload.create({ context, collection: 'services', data })
    console.log(`Сервис ${SLUG} создан.`)
  }
  process.exit(0)
}

process.on('unhandledRejection', (e) => {
  console.error('UNHANDLED REJECTION:', e)
  process.exit(1)
})

seed().catch((e) => {
  console.error('ОШИБКА В SEED:', e)
  process.exit(1)
})
