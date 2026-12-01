<script lang="ts">
  import Container from '../lib/components/Grid/Container.svelte';
  import Row from '../lib/components/Grid/Row.svelte';
  import Col from '../lib/components/Grid/Col.svelte';
</script>

<Container><Row g={3}><Col xs={12} md={6} lg="auto" offsetMd={3}>A</Col><Col>B</Col></Row></Container>
