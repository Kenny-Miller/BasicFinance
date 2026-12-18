import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { provideHlmSidebarConfig } from '@spartan-ng/helm/sidebar';
import { provideOAuthClient } from 'angular-oauth2-oidc';
import { BarChart, LineChart } from 'echarts/charts';
import { GraphicComponent, GridComponent, TooltipComponent } from 'echarts/components';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { provideEchartsCore } from 'ngx-echarts';

import { routes } from './app.routes';
import { initializeOAuthFn } from './core/auth/auth.initializer';
import { authInterceptor } from './core/auth/auth.interceptor';
import { ENVIRONMENT_CONFIG, EnvironmentConfig } from './environment-config';

/**
 * @deprecated ECharts only backs `daily-spend-chart` until it moves to `@spartan-ng/helm/chart`
 * (FE-41). New charts use the spartan chart.
 */
echarts.use([
  BarChart,
  GraphicComponent,
  GridComponent,
  CanvasRenderer,
  TooltipComponent,
  LineChart,
]);

export const createAppConfig = (config: EnvironmentConfig): ApplicationConfig => {
  return {
    providers: [
      provideBrowserGlobalErrorListeners(),
      provideRouter(routes, withComponentInputBinding()),
      provideHttpClient(withInterceptors([authInterceptor])),
      provideOAuthClient(),
      provideAppInitializer(initializeOAuthFn),
      provideEchartsCore({ echarts }),
      provideHlmSidebarConfig({ sidebarWidth: '15.75rem' }),
      { provide: ENVIRONMENT_CONFIG, useValue: config },
    ],
  };
};
