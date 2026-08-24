<template>
  <router-view />
  <AppNotifier />
  <ApprovalActionModal />
</template>

<script setup>
import AppNotifier from '@/components/AppNotifier.vue'
import ApprovalActionModal from '@/components/ApprovalActionModal.vue'
</script>
