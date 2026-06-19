import { lazy, Suspense } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { Spin } from 'antd';
import BasicLayout from '@/layouts/BasicLayout';
import RequireAuth from './RequireAuth';

const Login = lazy(() => import('@/pages/Login'));
const Home = lazy(() => import('@/pages/Home'));
const User = lazy(() => import('@/pages/System/User'));
const Role = lazy(() => import('@/pages/System/Role'));
const Permission = lazy(() => import('@/pages/System/Permission'));
const Department = lazy(() => import('@/pages/System/Department'));
const Major = lazy(() => import('@/pages/System/Major'));
const TopicDeclare = lazy(() => import('@/pages/Topic/Declare'));
const TopicReview = lazy(() => import('@/pages/Topic/Review'));
const TopicLibrary = lazy(() => import('@/pages/Topic/Library'));
const TopicApply = lazy(() => import('@/pages/TopicApply'));
const DocumentTaskBook = lazy(() => import('@/pages/Document/TaskBook'));
const DocumentProposal = lazy(() => import('@/pages/Document/Proposal'));
const DocumentMidterm = lazy(() => import('@/pages/Document/Midterm'));
const DocumentFinal = lazy(() => import('@/pages/Document/Final'));
const Forbidden = lazy(() => import('@/pages/403'));
const NotFound = lazy(() => import('@/pages/404'));

const withSuspense = (element: React.ReactNode) => (
  <Suspense
    fallback={
      <div style={{ display: 'flex', minHeight: '60vh', alignItems: 'center', justifyContent: 'center' }}>
        <Spin size="large" />
      </div>
    }
  >
    {element}
  </Suspense>
);

const routes: RouteObject[] = [
  {
    path: '/login',
    element: withSuspense(<Login />),
  },
  {
    path: '/',
    element: (
      <RequireAuth>
        <BasicLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: withSuspense(<Home />) },
      { path: 'system/user', element: withSuspense(<User />) },
      { path: 'system/role', element: withSuspense(<Role />) },
      { path: 'system/permission', element: withSuspense(<Permission />) },
      { path: 'system/department', element: withSuspense(<Department />) },
      { path: 'system/major', element: withSuspense(<Major />) },
      { path: 'topic/declare', element: withSuspense(<TopicDeclare />) },
      { path: 'topic/review', element: withSuspense(<TopicReview />) },
      { path: 'topic/library', element: withSuspense(<TopicLibrary />) },
      { path: 'topicApply', element: withSuspense(<TopicApply />) },
      { path: 'document/taskbook', element: withSuspense(<DocumentTaskBook />) },
      { path: 'document/proposal', element: withSuspense(<DocumentProposal />) },
      { path: 'document/midterm', element: withSuspense(<DocumentMidterm />) },
      { path: 'document/final', element: withSuspense(<DocumentFinal />) },
    ],
  },
  { path: '/403', element: withSuspense(<Forbidden />) },
  { path: '/404', element: withSuspense(<NotFound />) },
  { path: '*', element: withSuspense(<NotFound />) },
];

export const router = createBrowserRouter(routes);
