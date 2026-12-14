<script lang="ts" setup>
const config = useRuntimeConfig()
const route = useRoute()
const { data: page } = await useAsyncData(route.path, () => {
  return queryCollection('articles').path(route.path).first()
})
const toAbsoluteUrl = (path?: string) => {
  if (!path) return undefined
  // すでに http(s):// で始まる場合はそのまま返す
  if (/^https?:\/\//.test(path)) return path

  const origin = config.public.frontendOrigin.replace(/\/+$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${origin}${normalizedPath}`
}
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}/${mm}/${dd}`
}
useSeoMeta({
  title: () => page.value?.title ?? '',
  ogTitle: () => page.value?.title ?? '',
  description: () => page.value?.description ?? '',
  ogDescription: () => page.value?.description ?? '',
  ogImage: () => toAbsoluteUrl(page.value?.image?.src) ?? 'https://www.nsi-m.xyz/img/thumbdef.png',
  twitterCard: 'summary_large_image'
})

</script>

<template>
  <headertop/>
  <template v-if="page">
    <div class="flexbox">
      <div class="atcontainer">
        <h2>{{ page.title }}</h2>
        <span>{{ formatDate(page.date) }}</span>
        <img :src="page.image.src" :alt="page.image.alt" style="max-width: 100%;"/>
      </div>
      <div class="accontainer">
        <div class="aicontainer">
          <img :src="page.image1.src" :alt="page.image1.alt" style="max-width: 100%;"/>
          <a :href="page.image1.reference" target="_blank"><span style="width: 100%; text-align: right;">{{ page.image1.reference }}</span></a>
        </div>
        <div class="abcontainer">
          <h3>{{ page.chapter1 }}</h3>
          <MDC class="abcontainerp" :value="page.body1" />
        </div>
      </div>
      <div class="accontainer">
        <div class="abcontainer">
          <h3>{{ page.chapter2 }}</h3>
          <MDC class="abcontainerp" :value="page.body2" />
        </div>
        <div class="aicontainer">
          <img :src="page.image2.src" :alt="page.image2.alt" style="max-width: 100%;"/>
          <a :href="page.image2.reference" target="_blank"><span style="width: 100%; text-align: right;">{{ page.image2.reference }}</span></a>
        </div>
      </div>
      <div class="accontainer">
        <div class="aicontainer">
          <img :src="page.image3.src" :alt="page.image3.alt" style="max-width: 100%;"/>
          <a :href="page.image3.reference" target="_blank"><span style="width: 100%; text-align: right;">{{ page.image3.reference }}</span></a>
        </div>
        <div class="abcontainer">
          <h3>{{ page.chapter3 }}</h3>
          <MDC class="abcontainerp" :value="page.body3" />
        </div>
      </div>
      <div class="accontainer">
        <div class="abcontainer">
          <h3>{{ page.chapter4 }}</h3>
          <MDC class="abcontainerp" :value="page.body4" />
        </div>
        <div class="aicontainer">
          <img :src="page.image4.src" :alt="page.image4.alt" style="max-width: 100%;"/>
          <a :href="page.image4.reference" target="_blank"><span style="width: 100%; text-align: right;">{{ page.image4.reference }}</span></a>
        </div>
      </div>
    <div class="flexboxa">
      <ContentRenderer :value="page" />
    </div>
    <div class="flexboxa">
      <NuxtLink to="/articles/">記事一覧に戻る</NuxtLink>
    </div>
    
    
    </div>
  </template>
  
  <template v-else>
    <div class="empty-page">
      <h1>Page Not Found</h1>
      <p>Oops! The content you're looking for doesn't exist.</p>
      <NuxtLink to="/">Go back home</NuxtLink>
    </div>
  </template>
  <footern/>
</template>