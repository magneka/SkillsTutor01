<template>
  <header class="topbar">
    <nav>
      <RouterLink to="/">Home</RouterLink>
      <RouterLink to="/customers">Customers</RouterLink>
      <RouterLink to="/orders">Orders</RouterLink>
      <RouterLink to="/orders/new">New order</RouterLink>
    </nav>
  </header>
  <main>
    <RouterView />
  </main>
</template>
