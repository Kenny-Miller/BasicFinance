import { provideHttpClient } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { provideOAuthClient } from 'angular-oauth2-oidc';

import { AccountTypeClient } from '../../core/data-access/account-type-client';
import { LookbackRange } from '../../core/data-access/insight-client';
import { InstitutionClient } from '../../core/data-access/institution-client';
import { TransactionCategoryClient } from '../../core/data-access/transaction-category-client';
import { TransactionTypeClient } from '../../core/data-access/transaction-type-client';
import { ThemeService } from '../../core/theme/theme.service';
import { ENVIRONMENT_CONFIG } from '../../environment-config';
import { Home } from './home';
import { HomeService } from './home-service';

describe('Home', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideOAuthClient(),
        {
          provide: ENVIRONMENT_CONFIG,
          useValue: {
            basicFinanceApi: 'http://localhost:5001',
            openIdAuthority: 'https://localhost:8080/realms/basic-hub',
            openIdClientId: 'basic-finance-client',
          },
        },
        {
          provide: InstitutionClient,
          useValue: {
            myInstitutions: () => ({
              hasValue: () => true,
              value: () => [],
              error: () => null,
              reload: () => true,
            }),
          },
        },
        {
          provide: AccountTypeClient,
          useValue: {
            accountTypes: () => ({
              hasValue: () => true,
              value: () => [],
              error: () => null,
              reload: () => true,
            }),
          },
        },
        {
          provide: TransactionTypeClient,
          useValue: {
            transactionTypes: () => ({
              hasValue: () => true,
              value: () => [],
              error: () => null,
              reload: () => true,
            }),
          },
        },
        {
          provide: TransactionCategoryClient,
          useValue: {
            transactionCategories: () => ({
              hasValue: () => true,
              value: () => [],
              error: () => null,
              reload: () => true,
            }),
          },
        },
        {
          provide: HomeService,
          useValue: {
            error: () => undefined,
            data: () => ({
              networthOverTime: {
                networthTimeline: [
                  { date: '2026-10-01', networth: 36000 },
                  { date: '2026-10-31', networth: 37053.63 },
                ],
                totalNetworth: 37053.63,
                networthChange: 1053.63,
                networthChangePercentage: 2.93,
                page: {
                  windowStart: '2026-10-01',
                  windowEnd: '2026-10-31',
                  previousAsOf: null,
                  nextAsOf: null,
                },
              },
            }),
            networthLookbackRange: signal<LookbackRange>('OneYear'),
            networthRefreshing: () => false,
            refetchAll: () => ({}),
          },
        },
        {
          provide: ThemeService,
          useValue: {
            appTheme: () => 'light',
          },
        },
      ],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(Home);
    const component = fixture.componentInstance;
    expect(component).toBeTruthy();
  });
});
