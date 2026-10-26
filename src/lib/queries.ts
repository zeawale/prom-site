import { getPayload } from 'payload'
import config from '@payload-config'
import type { Where } from 'payload'
import type { Service } from '@/payload-types'
import type { Program } from '@/payload-types'

/** Общий фильтр видимости. Используется во ВСЕХ выборках сервисов. */
export const VISIBLE: Where = { isHidden: { not_equals: true } }

/**
 * Проверка, что глобал вообще заполняли.
 *
 * Глобал, который ни разу не сохраняли, Payload отдаёт без полей: findGlobal
 * возвращает объект, где required-поля равны undefined, хотя сгенерированный
 * тип обещает строку. Дальше это прилетает в компонент и падает где-нибудь
 * на `body.split('\n')` — сообщением, по которому непонятно, что случилось.
 *
 * Отсюда правило по проекту: страница падает громко, а не рисует пустоту.
 * `?? ''` в компонентах — это не «страница пережила», это молча выкаченная
 * в прод дырка, которую дымовой тест ещё и не увидит (h1 есть, он пустой).
 * Проверка стоит в геттере, в одном месте: страницы уже получают заполненный
 * глобал и не защищаются по второму разу.
 *
 * Проверяются только обязательные поля верхнего уровня — те, без которых
 * страница бессмысленна. Необязательные (`counters`, `photo`, подписи
 * карточек) остаются на совести компонентов, там `?? []` уместен.
 */
function assertFilled<T extends object>(doc: T, slug: string, keys: readonly (keyof T)[]): T {
  const missing = keys.filter((key) => doc[key] === undefined || doc[key] === null)

  if (missing.length) {
    throw new Error(
      `Глобал «${slug}» не заполнен: нет полей ${missing.map(String).join(', ')}. ` +
        'Прогоните сид или сохраните страницу в админке.',
    )
  }

  return doc
}

export async function getSettings() {
  const payload = await getPayload({ config })
  return payload.findGlobal({ slug: 'settings' })
}

export type SidebarItem = {
  slug: string
  title: string
  icon?: string | null
  count: number
  href: string
}

export async function getSidebar(services?: Service[]): Promise<{
  flags: SidebarItem[]
  categories: SidebarItem[]
  total: number
}> {
  const payload = await getPayload({ config })

  const { docs: cats } = await payload.find({
    collection: 'categories',
    limit: 100,
    sort: 'order',
    pagination: false,
  })

  const list =
    services ??
    (
      await payload.find({
        collection: 'services',
        where: VISIBLE,
        limit: 0,
        depth: 1,
        pagination: false,
      })
    ).docs

  const countBy = (fn: (s: Service) => boolean) => list.filter(fn).length

  const flags: SidebarItem[] = [
    {
      slug: 'popular',
      title: 'Популярное',
      icon: 'chart',
      count: countBy((s) => s.isPopular === true),
      href: '/services/popular',
    },
    {
      slug: 'new',
      title: 'Новинки',
      icon: 'sparkle',
      count: countBy((s) => s.isNew === true),
      href: '/services/new',
    },
  ].filter((f) => f.count > 0)

  const categories: SidebarItem[] = cats.map((c) => ({
    slug: c.slug,
    title: c.title,
    icon: c.icon,
    count: countBy((s) => typeof s.category === 'object' && s.category?.slug === c.slug),
    href: `/services/${c.slug}`,
  }))

  return { flags, categories, total: list.length }
}

export const getPrograms = async (): Promise<Program[]> => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'programs',
    sort: 'order',
    limit: 100,
    // depth 0: связей у коллекции нет, глубже ходить незачем
    depth: 0,
  })
  return docs
}

/** Одна программа по слагу. undefined, если такой нет */
export const getProgram = async (slug: string): Promise<Program | undefined> => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'programs',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  return docs[0]
}

/** Общая шапка раздела и дисклеймер */
export const getProgramsSection = async () => {
  const payload = await getPayload({ config })
  return payload.findGlobal({ slug: 'programs-section', depth: 0 })
}

/** Страница /its целиком */
export const getITS = async () => {
  const payload = await getPayload({ config })
  // depth: 1, в отличие от соседей: строки таблицы ссылаются на карточки
  // каталога, и нужен документ, а не число
  return payload.findGlobal({ slug: 'its', depth: 2 })
}

/** Страница /fresh целиком */
export const getFresh = async () => {
  const payload = await getPayload({ config })
  // depth: 0 — связей внутри нет, в отличие от ITS с его ссылками на каталог
  return payload.findGlobal({ slug: 'fresh', depth: 0 })
}

/** Страница /grm целиком */
export const getGrm = async () => {
  const payload = await getPayload({ config })
  // depth: 0 — как у Fresh, связей внутри нет
  return payload.findGlobal({ slug: 'grm', depth: 0 })
}

/** Один юридический документ по слагу. undefined, если его нет в базе */
export const getLegalPage = async (slug: 'privacy' | 'cookie' | 'consent') => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'legal-pages',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  return docs[0]
}

/**
 * Версия согласия для записи в заявку.
 * Живёт в документе, а не в константе: текст согласия правится в админке,
 * и версия обязана меняться вместе с ним. Константа в lib/consent.ts
 * осталась запасным значением на случай, когда документа ещё нет.
 */
export const getConsentVersion = async (): Promise<string | undefined> => {
  const doc = await getLegalPage('consent')
  return doc?.version ?? undefined
}

/** Блок сравнения. Один и тот же на /fresh и на /grm */
export const getFreshVsGrm = async () => {
  const payload = await getPayload({ config })
  return payload.findGlobal({ slug: 'fresh-vs-grm', depth: 0 })
}

export const getAbout = async () => {
  const payload = await getPayload({ config })
  // depth: 1 — фото директора это upload-связь, без глубины вместо
  // документа приедет id. Отзывы страница берёт отдельным запросом
  const about = await payload.findGlobal({ slug: 'about', depth: 1 })
  return assertFilled(about, 'about', ['title', 'body'])
}

/**
 * Страница /contacts.
 *
 * depth: 0 — связей внутри нет. Сами реквизиты живут в Settings, здесь
 * только заголовки карточек, подписи и настройки карты.
 */
export const getContacts = async () => {
  const payload = await getPayload({ config })
  const contacts = await payload.findGlobal({ slug: 'contacts', depth: 0 })
  return assertFilled(contacts, 'contacts', ['title', 'lead'])
}

/**
 * Тексты cookie-баннера. Читаются в корневом layout, то есть на каждой
 * странице сайта.
 */
export const getCookieBanner = async () => {
  const payload = await getPayload({ config })
  const banner = await payload.findGlobal({ slug: 'cookie-banner', depth: 0 })
  /* Проверяется и группа settings: баннер стоит в корневом layout, и
     обращение к пустой группе уронило бы не одну страницу, а все 97 */
  return assertFilled(banner, 'cookie-banner', ['version', 'title', 'text', 'settings'])
}

export const getHome = async () => {
  const payload = await getPayload({ config })
  // depth: 0 — связей внутри глобала нет: отзывы и карточки сервисов
  // страница берёт отдельными запросами
  return payload.findGlobal({ slug: 'home', depth: 0 })
}

/**
 * Отзывы для главной. Отдельный запрос, а не поле глобала: те же карточки
 * идут на «О компании», а дублировать цитату в двух местах — верный способ
 * получить две её версии.
 */
export const getHomeReviews = async () => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'reviews',
    where: { showOnHome: { equals: true } },
    limit: 3,
    depth: 0,
    sort: 'order',
  })
  return docs
}

/**
 * Все отзывы для «О компании», в порядке поля order.
 *
 * Без фильтра showOnHome, в отличие от getHomeReviews: флаг решает, кто
 * попадает на главную, а на странице о компании выводятся все.
 */
export const getAllReviews = async () => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'reviews',
    limit: 0,
    pagination: false,
    depth: 0,
    sort: 'order',
  })
  return docs
}

/**
 * Популярные сервисы и новинки каталога — лента блока «Сервисы 1С» на
 * главной. Новинки идут первыми: их выносят на главную, чтобы заметили,
 * а в конце прокрутки до них мало кто доходит.
 *
 * Лимит по умолчанию щедрый: блок прокручивается горизонтально и должен
 * показывать все сервисы с этими флагами, а не первые три. Число
 * оставлено предохранителем на случай, если флаг когда-нибудь проставят
 * всему каталогу.
 *
 * depth: 1 обязателен: карточка открывает попап вызовом
 * open(categorySlug, slug), и без глубины category останется числом.
 * Тот же подводный камень, что у getITS.
 */
export const getHomeServices = async (limit = 24): Promise<Service[]> => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'services',
    where: {
      and: [VISIBLE, { or: [{ isPopular: { equals: true } }, { isNew: { equals: true } }] }],
    },
    limit,
    depth: 1,
    sort: ['-isNew', 'title'],
  })
  return docs
}
