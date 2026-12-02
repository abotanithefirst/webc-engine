/* GNU as, 16-bit Intel syntax. A real boot sector and second sector. */
.code16
.intel_syntax noprefix
.section .text
.global _start
_start:
    cli
    xor ax, ax
    mov ds, ax
    mov es, ax
    mov ss, ax
    mov sp, 0x7c00
    sti
    cld
    mov si, offset banner
    call puts
    mov bx, 0x7e00
    mov ax, 0x0201
    mov cx, 0x0002
    xor dx, dx
    int 0x13
    jc failed
    jmp stage2
failed:
    mov si, offset error
    call puts
    hlt
puts:
    lodsb
    test al, al
    jz done
    mov ah, 0x0e
    int 0x10
    jmp puts
done:
    ret
banner: .asciz "WebC x86 BIOS\r\nLoading sector 2...\r\n"
error: .asciz "Disk read failed\r\n"
.org 510
.word 0xaa55
stage2:
    mov si, offset stage2_msg
    call puts
    mov ax, 0x1234
    mov bx, 0x1111
    add ax, bx
    cmp ax, 0x2345
    jne fail2
    push ax
    pop dx
    cmp dx, 0x2345
    jne fail2
    mov si, offset copy_msg
    mov di, 0x8000
    mov cx, copy_end-copy_msg
    rep movsb
    mov si, 0x8000
    call puts
    mov ax, 0x7fff
    add ax, 1
    jno fail2
    mov ax, 0xbeef
    hlt
fail2:
    mov si, offset bad
    call puts
    mov ax, 0xdead
    hlt
stage2_msg: .asciz "Stage 2 running.\r\n"
copy_msg: .asciz "ALU, stack, flags and REP MOVSB: OK\r\nHello from 16-bit x86!\r\n"
copy_end:
bad: .asciz "CPU self-check failed\r\n"
.org 1024
