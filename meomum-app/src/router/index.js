import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'

// 로그인해야만 볼 수 있는 화면. 여행/기록/리포트는 전부 user_id 소유권 검증이 붙어 있어 미로그인 상태로는 호출할 수 없다.
const PROTECTED_ROUTES = new Set([
  'trip-plan',
  'my-page',
  'report',
  'healing-reflection',
  'status-check',
  'ai-recommendation',
  'photo-booth',
  'setlog-detail',
])

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/pages/Home/HomePage.vue'),
    },
    {
      path: '/explore',
      name: 'explore',
      component: () => import('@/pages/Explore/ExplorePage.vue'),
    },
    {
      path: '/feed',
      name: 'feed',
      component: () => import('@/pages/Feed/FeedPage.vue'),
    },
    {
      path: '/wellness-test',
      name: 'wellness-test-intro',
      component: () => import('@/pages/WellnessTest/WellnessTestIntroPage.vue'),
    },
    {
      path: '/wellness-test/questions',
      name: 'wellness-test-questions',
      component: () => import('@/pages/WellnessTest/WellnessTestQuestionsPage.vue'),
    },
    {
      path: '/wellness-test/result',
      name: 'wellness-test-result',
      component: () => import('@/pages/WellnessTest/WellnessTestResultPage.vue'),
    },
    {
      path: '/status-check',
      name: 'status-check',
      component: () => import('@/pages/StatusCheck/StatusCheckPage.vue'),
    },
    {
      path: '/ai-recommendation',
      name: 'ai-recommendation',
      component: () => import('@/pages/AIRecommendation/AIRecommendationPage.vue'),
    },
    {
      path: '/facilities/:facilityId',
      name: 'program-detail',
      component: () => import('@/pages/ProgramDetail/ProgramDetailPage.vue'),
      props: true,
    },
    {
      path: '/trip-plan',
      name: 'trip-plan',
      component: () => import('@/pages/TripPlan/TripPlanPage.vue'),
    },
    {
      path: '/trips/:tripId/photo-booth',
      name: 'photo-booth',
      component: () => import('@/pages/PhotoBooth/PhotoBoothPage.vue'),
    },
    {
      path: '/setlogs/:setlogId',
      name: 'setlog-detail',
      component: () => import('@/pages/Setlog/SetlogDetailPage.vue'),
    },
    {
      path: '/healing-reflection',
      name: 'healing-reflection',
      component: () => import('@/pages/HealingReflection/HealingReflectionPage.vue'),
    },
    {
      path: '/report/:reportId?',
      name: 'report',
      component: () => import('@/pages/Report/ReportPage.vue'),
      props: true,
    },
    {
      path: '/my',
      name: 'my-page',
      component: () => import('@/pages/MyPage/MyPage.vue'),
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/pages/Auth/LoginPage.vue'),
    },
    {
      path: '/signup',
      name: 'signup',
      component: () => import('@/pages/Auth/SignUpPage.vue'),
    },
    {
      path: '/auth/kakao/callback',
      name: 'kakao-callback',
      component: () => import('@/pages/Auth/KakaoCallbackPage.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      redirect: { name: 'home' },
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.beforeEach((to) => {
  if (PROTECTED_ROUTES.has(to.name)) {
    const authStore = useAuthStore()
    if (!authStore.isAuthenticated) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
  }
  return true
})

export default router
