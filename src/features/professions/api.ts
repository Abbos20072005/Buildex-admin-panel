import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Paginated } from "@/shared/api";

export interface ProfessionRef {
  id: number;
  code: string;
  name: string;
}

export interface Profession extends ProfessionRef {
  name_uz: string;
  name_ru: string;
  icon: string | null;
  position: number;
  is_active: boolean;
  categories: { id: number; name: string; is_active: boolean }[];
  customers_count: number;
}

export interface ProfessionInput {
  /** only on create */
  code?: string;
  name_uz: string;
  name_ru: string;
  is_active: boolean;
  /** replaces the whole list; the order is the order on the home page */
  categories: number[];
}

export interface ProfessionChange {
  id: number;
  old_profession: ProfessionRef | null;
  new_profession: ProfessionRef | null;
  source: string | null;
  by_customer: boolean;
  channel: string | null;
  created_at: string;
}

const KEY = ["professions"] as const;

/** All professions, in the order the customer sees them (there are about ten). */
export function useProfessionsQuery() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () =>
      (
        await api.get<Paginated<Profession>>("/professions/", {
          ordering: "position",
          page_size: 100,
        })
      ).results,
  });
}

export function useProfessionHistoryQuery(customerId: number) {
  return useQuery({
    queryKey: ["customers", customerId, "profession-history"],
    queryFn: async () =>
      (await api.get<Paginated<ProfessionChange>>(`/customers/${customerId}/profession-history/`))
        .results,
  });
}

function useProfessionsMutation<V>(mutationFn: (value: V) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => client.invalidateQueries({ queryKey: KEY }) });
}

export const useSaveProfession = () =>
  useProfessionsMutation(
    async ({ id, input, icon }: { id: number | null; input: ProfessionInput; icon?: File }) => {
      const saved = id
        ? await api.patch<Profession>(`/professions/${id}/`, input)
        : await api.post<Profession>("/professions/", input);
      // the file goes on its own: the rest stays JSON, with its list of categories
      if (icon) {
        const form = new FormData();
        form.append("icon", icon);
        await api.patch(`/professions/${saved.id}/`, form);
      }
    },
  );

export const useDeleteProfession = () =>
  useProfessionsMutation((id: number) => api.delete(`/professions/${id}/`));

export const useReorderProfessions = () =>
  useProfessionsMutation((ids: number[]) => api.post("/professions/reorder/", { ids }));
