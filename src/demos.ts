export function openDemo(id:string, sample:HTMLElement, title:HTMLElement, paused:boolean) {
  title.textContent=id
  return ()=>sample.replaceChildren()
}
