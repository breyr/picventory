<script lang="ts">
	export let showModal: boolean;
	export let ariaLabel = "Dialog";

	let dialog: HTMLDialogElement;

	$: if (dialog) {
		if (showModal && !dialog.open) {
			dialog.showModal();
		} else if (!showModal && dialog.open) {
			dialog.close();
		}
	}
</script>

<dialog
	bind:this={dialog}
	aria-label={ariaLabel}
	on:close={() => (showModal = false)}
	class="modal modal-bottom sm:modal-middle"
>
	<div class="modal-box bg-base-100 border border-base-300 max-h-[85dvh] overflow-y-auto overscroll-contain pb-[max(1.5rem,env(safe-area-inset-bottom))]">
		<slot name="header" />
		<div class="mt-4">
			<slot />
		</div>
	</div>
	<form method="dialog" class="modal-backdrop">
		<button type="submit">close</button>
	</form>
</dialog>
