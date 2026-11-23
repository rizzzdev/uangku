<script lang="ts">
  import { Button, Icon } from '../atoms';

  interface PaginationControlProperties {
    currentPage: number;
    totalRecords: number;
    recordsPerPage?: number;
    onpagechange?: (nextPage: number) => void;
  }

  const {
    currentPage,
    totalRecords,
    recordsPerPage = 20,
    onpagechange
  }: PaginationControlProperties = $props();

  const totalPages = $derived(Math.max(1, Math.ceil(totalRecords / recordsPerPage)));
  const startIndex = $derived(totalRecords === 0 ? 0 : (currentPage - 1) * recordsPerPage + 1);
  const endIndex = $derived(Math.min(currentPage * recordsPerPage, totalRecords));

  function handlePreviousPage(): void {
    if (currentPage > 1 && onpagechange) {
      onpagechange(currentPage - 1);
    }
  }

  function handleNextPage(): void {
    if (currentPage < totalPages && onpagechange) {
      onpagechange(currentPage + 1);
    }
  }
</script>

<div class="flex flex-col sm:flex-row items-center justify-between gap-4 py-3 px-2 border-t border-white/[0.07] text-xs text-[#8E8B96]">
  <div>
    Menampilkan <span class="font-semibold text-[#F2F0EA]">{startIndex}</span> - <span class="font-semibold text-[#F2F0EA]">{endIndex}</span> dari <span class="font-semibold text-[#F2F0EA]">{totalRecords}</span> data
  </div>
  <div class="flex items-center gap-2">
    <Button
      variant="secondary"
      disabled={currentPage <= 1}
      onclick={handlePreviousPage}
      className="px-3 py-1.5 text-xs"
    >
      <Icon name="chevron_left" size={16} />
      <span>Sebelumnya</span>
    </Button>
    <span class="px-2 font-medium text-[#F2F0EA]">
      Halaman {currentPage} dari {totalPages}
    </span>
    <Button
      variant="secondary"
      disabled={currentPage >= totalPages}
      onclick={handleNextPage}
      className="px-3 py-1.5 text-xs"
    >
      <span>Selanjutnya</span>
      <Icon name="chevron_right" size={16} />
    </Button>
  </div>
</div>
