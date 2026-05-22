/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as categories from "../categories.js";
import type * as clients from "../clients.js";
import type * as crons from "../crons.js";
import type * as dashboard from "../dashboard.js";
import type * as documents from "../documents.js";
import type * as expenses from "../expenses.js";
import type * as expensesByMonth from "../expensesByMonth.js";
import type * as incomes from "../incomes.js";
import type * as invoices from "../invoices.js";
import type * as legal from "../legal.js";
import type * as notifications from "../notifications.js";
import type * as profit from "../profit.js";
import type * as spv from "../spv.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  categories: typeof categories;
  clients: typeof clients;
  crons: typeof crons;
  dashboard: typeof dashboard;
  documents: typeof documents;
  expenses: typeof expenses;
  expensesByMonth: typeof expensesByMonth;
  incomes: typeof incomes;
  invoices: typeof invoices;
  legal: typeof legal;
  notifications: typeof notifications;
  profit: typeof profit;
  spv: typeof spv;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
