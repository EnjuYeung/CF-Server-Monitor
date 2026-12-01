import { createRouter, createWebHashHistory } from 'vue-router'
import { isAdminEntryPage } from '../utils/adminAccess.js'

const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('../views/Dashboard.vue')
  },
  {
    path: '/admin',
    name: 'Admin',
    component: () => import('../views/admin/index.vue')
  },
  {
    path: '/server/:id',
    name: 'Server',
    component: () => import('../views/ServerDetail.vue')
  }
]

// Move entry parameters into the hash before Vue Router includes location.search in its base.
if (isAdminEntryPage) {
  const { pathname, search, hash } = window.location
  const adminHashQuery = /^#\/?admin(\?.*)?$/.exec(hash)?.[1]
  const query = new URLSearchParams(adminHashQuery)
  const hashKeys = new Set(query.keys())
  for (const [key, value] of new URLSearchParams(search)) {
    if (!hashKeys.has(key)) query.append(key, value)
  }
  const queryString = query.toString()
  const entryUrl = `${pathname}#/admin${queryString ? `?${queryString}` : ''}`
  if (entryUrl !== pathname + search + hash) {
    window.history.replaceState(window.history.state, '', entryUrl)
  }
}

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach(to => to.name === 'Admin' && !isAdminEntryPage ? '/' : true)

export default router
