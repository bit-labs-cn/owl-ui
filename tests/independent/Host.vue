<template>
  <header>独立布局验证</header>
  <router-view />
  <OwlDialogHost />
</template>

<style>
body {
  margin: 24px;
  font-family: sans-serif;
}
header {
  background: #123d37;
  color: white;
  padding: 18px;
  margin-bottom: 20px;
}
.el-button {
  --el-color-primary: #007565;
  border-radius: 0;
}
</style>
