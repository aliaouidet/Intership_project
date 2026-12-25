import { useQuery } from "@tanstack/react-query";

import { get } from "@/api/client";
import type { BusinessCase, ValueDashboard } from "@/api/types";

export const useValueDashboard = () =>
  useQuery({ queryKey: ["value-dashboard"], queryFn: () => get<ValueDashboard>("/value/dashboard") });

export const useBusinessCase = (opportunityId?: number) =>
  useQuery({
    queryKey: ["business-case", opportunityId],
    queryFn: () => get<BusinessCase>(`/value/business-case/${opportunityId}`),
    enabled: Boolean(opportunityId),
  });
