import { createRouter, createWebHistory } from 'vue-router'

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
      path: '/programs/:programId',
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
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      redirect: { name: 'home' },
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

export default router
