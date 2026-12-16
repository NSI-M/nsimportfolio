<script setup lang="ts">
import { useAuth as useLocalAuth } from '~/composables/useAuth'

type ArticleImage = {
  file: File | null
  previewUrl: string
  alt: string
  reference: string
}

type ArticleSection = {
  chapter: string
  body: string
}

definePageMeta({
  requiresAuth: false
})

const config = useRuntimeConfig()
const { tokenCookie } = useLocalAuth()
const today = new Date().toISOString().slice(0, 10)
const maxImageBytes = 15 * 1024 * 1024
const imageTypes: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/avif': 'avif'
}

const title = ref('')
const slug = ref('')
const date = ref(today)
const category1 = ref('')
const category2 = ref('')
const category3 = ref('')
const badge = ref('')
const author = ref('NSIM')
const images = reactive<ArticleImage[]>(
  Array.from({ length: 5 }, () => ({ file: null, previewUrl: '', alt: '', reference: '' }))
)
const sections = reactive<ArticleSection[]>(
  Array.from({ length: 4 }, () => ({ chapter: '', body: '' }))
)

const notice = ref('')
const errorMessage = ref('')
const isSending = ref(false)
const totalImageBytes = computed(() =>
  images.reduce((total, image) => total + (image.file?.size ?? 0), 0)
)

const yamlString = (value: string) => JSON.stringify(value)
const imageFileName = (image: ArticleImage, index: number) => {
  const extension = image.file ? imageTypes[image.file.type] : undefined
  return extension ? `${index === 0 ? '000' : index}.${extension}` : ''
}
const imagePath = (image: ArticleImage, index: number) => {
  const fileName = imageFileName(image, index)
  return fileName ? `/img/articles/${slug.value || 'article'}/${fileName}` : ''
}

const yamlField = (key: string, value: string, multiline = false) => {
  if (multiline && value) {
    const lines = value.replace(/\r\n/g, '\n').split('\n')
    return `${key}: |-\n${lines.map(line => `  ${line}`).join('\n')}`
  }
  return `${key}: ${yamlString(value)}`
}

const yamlImage = (key: string, image: ArticleImage, index: number) => [
  `${key}:`,
  `  src: ${yamlString(imagePath(image, index))}`,
  `  alt: ${yamlString(image.alt)}`,
  `  reference: ${yamlString(image.reference)}`
].join('\n')

const markdown = computed(() => {
  const frontmatter = [
    yamlField('title', title.value),
    yamlField('date', date.value),
    yamlField('category1', category1.value),
    yamlField('category2', category2.value),
    yamlField('category3', category3.value),
    yamlField('author', author.value),
    ...sections.flatMap((section, index) => [
      yamlField(`chapter${index + 1}`, section.chapter),
      yamlField(`body${index + 1}`, section.body, true)
    ]),
    ...images.map((image, index) => yamlImage(index === 0 ? 'image' : `image${index}`, image, index)),
    yamlField('badge', badge.value)
  ].join('\n')

  return `---\n${frontmatter}\n---\n`
})

const canSubmit = computed(() => Boolean(title.value.trim()))

function handleImageChange(event: Event, index: number) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  const image = images[index]
  if (!file || !image) return

  if (!imageTypes[file.type]) {
    errorMessage.value = 'JPEG・PNG・GIF・WebP・AVIF形式の画像を選択してください。'
    input.value = ''
    return
  }
  const otherImageBytes = totalImageBytes.value - (image.file?.size ?? 0)
  if (otherImageBytes + file.size > maxImageBytes) {
    errorMessage.value = '画像の合計サイズは15MB以内にしてください。'
    input.value = ''
    return
  }

  if (image.previewUrl) URL.revokeObjectURL(image.previewUrl)
  image.file = file
  image.previewUrl = URL.createObjectURL(file)
  errorMessage.value = ''
}

function clearImage(index: number) {
  const image = images[index]
  if (!image) return
  if (image.previewUrl) URL.revokeObjectURL(image.previewUrl)
  image.file = null
  image.previewUrl = ''
  errorMessage.value = ''
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('画像ファイルを読み込めませんでした。'))
        return
      }
      resolve(reader.result.slice(reader.result.indexOf(',') + 1))
    }
    reader.onerror = () => reject(reader.error ?? new Error('画像ファイルを読み込めませんでした。'))
    reader.readAsDataURL(file)
  })
}

function downloadMarkdown() {
  if (!canSubmit.value) {
    errorMessage.value = 'タイトルを入力してください。'
    return
  }

  const file = new Blob([markdown.value], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = `${slug.value || 'article'}.md`
  link.click()
  URL.revokeObjectURL(url)
}

async function submitArticle() {
  errorMessage.value = ''
  notice.value = ''
  const token = tokenCookie.value

  if (!canSubmit.value) {
    errorMessage.value = 'タイトルを入力してください。'
    return
  }
  if (!token) {
    errorMessage.value = '送信にはサインインが必要です。'
    return
  }
  if (new TextEncoder().encode(markdown.value).length > 80000) {
    errorMessage.value = '記事が大きすぎます。本文を短くしてから送信してください。'
    return
  }
  if (totalImageBytes.value > maxImageBytes) {
    errorMessage.value = '画像の合計サイズは15MB以内にしてください。'
    return
  }

  isSending.value = true
  try {
    const submittedSlug = slug.value || 'article'
    const submittedImages = (await Promise.all(images.map(async (image, index) => {
      const file = image.file
      if (!file) return null
      const fileName = imageFileName(image, index)
      if (!fileName) return null
      return {
        filename: `${submittedSlug}-${fileName}`,
        contentType: file.type,
        content: await readFileAsBase64(file)
      }
    }))).filter((image): image is NonNullable<typeof image> => image !== null)
    const result = await $fetch<{ message: string }>('/api/articles/submissions', {
      baseURL: config.public.apiBase,
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: {
        title: title.value,
        slug: submittedSlug,
        markdown: markdown.value,
        images: submittedImages
      }
    })
    notice.value = result.message
  } catch (error: unknown) {
    console.error('記事送信エラー:', error)
    if (error && typeof error === 'object') {
      if (
        'data' in error &&
        error.data &&
        typeof error.data === 'object' &&
        'message' in error.data &&
        typeof error.data.message === 'string'
      ) {
        errorMessage.value = error.data.message
      } else if ('message' in error && typeof error.message === 'string') {
        errorMessage.value = error.message
      }
    }
    if (!errorMessage.value) {
      errorMessage.value = '記事を送信できませんでした。時間をおいて再度お試しください。'
    }
  } finally {
    isSending.value = false
  }
}

onBeforeUnmount(() => {
  for (const image of images) {
    if (image.previewUrl) URL.revokeObjectURL(image.previewUrl)
  }
})

useHead({
  title: '記事投稿フォーム',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }]
})
</script>

<template>
  <headertop />
  <main class="article-submit flexbox">
    <h2>記事投稿フォーム</h2>
    <p>記事掲載の前に管理者が内容を確認します。ページ下部のプレビューから記事イメージを確認してください。</p>

    <form @submit.prevent>
      <fieldset>
        <legend>記事情報</legend>
        <label>
          タイトル
          <input v-model="title" type="text" maxlength="120" required>
        </label>
        <label>
          ファイル名（半角英数字とハイフン）
          <input v-model="slug" type="text" placeholder="my-article">
        </label>
        <label>
          公開日
          <input v-model="date" type="date">
        </label>
        <label>
          カテゴリー1
          <input v-model="category1" type="text">
        </label>
        <label>
          カテゴリー2
          <input v-model="category2" type="text">
        </label>
        <label>
          カテゴリー3
          <input v-model="category3" type="text">
        </label>
        <label>
          バッジ表示
          <input v-model="badge" type="text">
        </label>
        <label>
          著者
          <input v-model="author" type="text">
        </label>
      </fieldset>

      <fieldset v-for="(section, index) in sections" :key="`section-${index}`">
        <legend>本文 {{ index + 1 }}</legend>
        <label>
          見出し
          <input v-model="section.chapter" type="text">
        </label>
        <label>
          本文（Markdown可）
          <textarea v-model="section.body" rows="8"></textarea>
        </label>
      </fieldset>

      <fieldset v-for="(image, index) in images" :key="`image-${index}`">
        <legend>{{ index === 0 ? 'メイン画像' : `画像 ${index}` }}</legend>
        <label>
          画像ファイル（JPEG・PNG・GIF・WebP・AVIF、合計15MBまで）
          <input :key="`${index}-${image.previewUrl}`" type="file" accept="image/jpeg,image/png,image/gif,image/webp,image/avif" @change="handleImageChange($event, index)">
        </label>
        <p v-if="image.file" class="selected-image">
          {{ image.file.name }}（{{ (image.file.size / 1024 / 1024).toFixed(2) }}MB）
          <button type="button" @click="clearImage(index)">画像を削除</button>
        </p>
        <label>
          代替テキスト
          <input v-model="image.alt" type="text">
        </label>
        <label>
          画像の参照元URL
          <input v-model="image.reference" type="url">
        </label>
      </fieldset>

      <div class="actions">
        <button type="button" :disabled="!canSubmit" @click="downloadMarkdown">
          Markdownをダウンロード
        </button>
        <button type="submit" :disabled="!canSubmit || isSending" @click="submitArticle">
          {{ isSending ? '送信中...' : '投稿' }}
        </button>
      </div>
    </form>

    <p v-if="notice" class="notice" role="status">{{ notice }}</p>
    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

    <section class="flexbox preview">
      <h2>記事プレビュー</h2>
      <p>記事ページでのレイアウトを確認できます。</p>
      <div class="flexbox">
        <div class="atcontainer">
          <h2>{{ title || '記事タイトル' }}</h2>
          <span>{{ date ? date.replace(/-/g, '/') : '' }}</span>
          <img v-if="images[0]?.previewUrl" :src="images[0].previewUrl" :alt="images[0].alt" style="max-width: 100%;">
        </div>
        <div v-for="(section, index) in sections" :key="`preview-section-${index}`" class="accontainer">
          <template v-if="index % 2 === 0">
            <div class="aicontainer">
              <img v-if="images[index + 1]?.previewUrl" :src="images[index + 1].previewUrl" :alt="images[index + 1].alt" style="max-width: 100%;">
              <a v-if="images[index + 1]?.reference" :href="images[index + 1].reference" target="_blank" rel="noopener noreferrer">
                <span>{{ images[index + 1].reference }}</span>
              </a>
            </div>
            <div class="abcontainer">
              <h3>{{ section.chapter }}</h3>
              <MDC v-if="section.body" class="abcontainerp" :value="section.body" />
            </div>
          </template>
          <template v-else>
            <div class="abcontainer">
              <h3>{{ section.chapter }}</h3>
              <MDC v-if="section.body" class="abcontainerp" :value="section.body" />
            </div>
            <div class="aicontainer">
              <img v-if="images[index + 1]?.previewUrl" :src="images[index + 1].previewUrl" :alt="images[index + 1].alt" style="max-width: 100%;">
              <a v-if="images[index + 1]?.reference" :href="images[index + 1].reference" target="_blank" rel="noopener noreferrer">
                <span>{{ images[index + 1].reference }}</span>
              </a>
            </div>
          </template>
        </div>
      </div>
    </section>
  </main>
  <footern />
</template>

<style scoped>
.article-submit {
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  box-sizing: border-box;
}

.article-submit form {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

fieldset {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  min-width: 0;
  margin: 1.5rem 0;
  padding: 1rem;
  border: 1px solid #bbb;
  box-sizing: border-box;
}

label {
  display: grid;
  gap: 0.4rem;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

input,
textarea {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  padding: 0.6rem;
  border: 1px solid #888;
  border-radius: 4px;
  box-sizing: border-box;
}

textarea {
  resize: vertical;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  width: 100%;
}

button {
  padding: 0.7rem 1rem;
  cursor: pointer;
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.notice {
  color: #176b32;
}

.error {
  color: #b42318;
}

.preview {
  margin-top: 2rem;
}

.selected-image {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin: 0;
  overflow-wrap: anywhere;
}

.preview > h2,
.preview > p {
  margin-bottom: 1rem;
}

.preview .flexbox {
  padding-top: 0;
}
</style>
