import * as migration_20260924_143320_initial from './20260924_143320_initial'
import * as migration_20260929_150731_drop_state_labels from './20260929_150731_drop_state_labels'
import * as migration_20261001_105107_add_about_photo_caption from './20261001_105107_add_about_photo_caption'
import * as migration_20261001_112229_drop_review_role from './20261001_112229_drop_review_role'
import * as migration_20261016_122014_add_product_faq from './20261016_122014_add_product_faq'
import * as migration_20261026_184343_payload_3_92_reset_password_requested_at from './20261026_184343_payload_3_92_reset_password_requested_at'

export const migrations = [
  {
    up: migration_20260924_143320_initial.up,
    down: migration_20260924_143320_initial.down,
    name: '20260924_143320_initial',
  },
  {
    up: migration_20260929_150731_drop_state_labels.up,
    down: migration_20260929_150731_drop_state_labels.down,
    name: '20260929_150731_drop_state_labels',
  },
  {
    up: migration_20261001_105107_add_about_photo_caption.up,
    down: migration_20261001_105107_add_about_photo_caption.down,
    name: '20261001_105107_add_about_photo_caption',
  },
  {
    up: migration_20261001_112229_drop_review_role.up,
    down: migration_20261001_112229_drop_review_role.down,
    name: '20261001_112229_drop_review_role',
  },
  {
    up: migration_20261016_122014_add_product_faq.up,
    down: migration_20261016_122014_add_product_faq.down,
    name: '20261016_122014_add_product_faq',
  },
  {
    up: migration_20261026_184343_payload_3_92_reset_password_requested_at.up,
    down: migration_20261026_184343_payload_3_92_reset_password_requested_at.down,
    name: '20261026_184343_payload_3_92_reset_password_requested_at',
  },
]
