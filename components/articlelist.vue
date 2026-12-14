<script setup lang="ts">
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}/${mm}/${dd}`
}
const { data: posts } = await useAsyncData('items', () => {
  return queryCollection('articles').order('date', 'DESC').all()
})
</script>

<template>
  <div :key="currentCategory2" class="flexbox">
    <h2 style="width: 100%; text-align: center;"><span style="font-family: 'adobe-caslon-pro';">ARTICLES</span></h2>
  </div>
  <div class="flexboxa">
          <NuxtLink :to="post.path" external v-for="post in posts" :key="`items-${post.id}`" class="articleitem">
              <div class="articleimg">
                <img
                  v-if="post.image"
                  :src="post.image.src"
                  :alt="post.image.alt"
                />
              </div>
              <div class="articleinfo">
                <div class="articleinfodata">
                  <span class="articlebudge">
                    {{ post.badge }}-{{ formatDate(post.date) }}
                  </span>
                </div>
                <div class="articletitle">
                  <p>
                    {{ post.title }}
                  </p>
                </div>
              </div>
          </NuxtLink>
  </div>
</template>