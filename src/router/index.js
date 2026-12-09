import { createRouter, createWebHistory } from 'vue-router';
import Layout from '../views/Layout.vue';

const routes = [
  {
    path: '/login',
    component: () => import('../views/Login.vue'),
  },
  {
    path: '/forgot-password',
    component: () => import('../views/ForgotPassword.vue'),
  },
  {
    path: '/reset-password',
    component: () => import('../views/ResetPassword.vue'),
  },
  {
    path: '/',
    component: Layout,
    children: [
      { path: '', name: 'dashboard', component: () => import('../views/Dashboard.vue') },
      { path: 'balance', name: 'balance', component: () => import('../views/Balance.vue') },
      { path: 'products', name: 'products', component: () => import('../views/Products.vue') },
      { path: 'suppliers', name: 'suppliers', component: () => import('../views/Suppliers.vue') },
      { path: 'orders', name: 'orders', component: () => import('../views/Orders.vue') },
      { path: 'orders/:no', name: 'orderDetail', component: () => import('../views/OrderDetail.vue') },
      { path: 'shipments', name: 'shipments', component: () => import('../views/Shipments.vue') },
      { path: 'credentials', name: 'credentials', component: () => import('../views/Credentials.vue') },
      { path: 'profile', name: 'profile', component: () => import('../views/Profile.vue') },
    ],
  },
];

const router = createRouter({
  history: createWebHistory('/cn-seller/'),
  routes,
});

router.beforeEach((to) => {
  const publicPaths = ['/login', '/forgot-password', '/reset-password'];
  if (publicPaths.includes(to.path)) return true;
  if (!localStorage.getItem('cn_seller_token')) return '/login';
  return true;
});

export default router;
