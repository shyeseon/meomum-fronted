<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from './components/common/AppHeader.vue'
import AppNavigation from './components/common/AppNavigation.vue'

const route = useRoute()

const pagesWithoutHeader = ['wellness-test-questions', 'healing-reflection', 'trip-plan', 'login', 'signup', 'program-detail']
const pagesWithoutNav = ['login', 'signup']

const showHeader = computed(() => !pagesWithoutHeader.includes(route.name))
const showNav = computed(() => !pagesWithoutNav.includes(route.name))
</script>

<template>
  <div id="app-shell">
    <AppHeader v-if="showHeader" />
    <RouterView />
    <AppNavigation v-if="showNav" />
  </div>
</template>

<style>
#app-shell {
  position: relative;
}
</style>
