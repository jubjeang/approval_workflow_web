<template>
  <ApprovalList all-mode />
</template>

<script setup>
// "All List": read-only list of every submitted document in the company, for Administrator and Secretary Director. Thin wrapper (own component => own route instance) around ApprovalList.
import ApprovalList from '@/pages/ApprovalList.vue'
</script>
